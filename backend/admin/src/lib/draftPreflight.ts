type Size = { short: number; long: number; unitKnown: boolean };

const dimensions = /(?:^|[^\d.])(\d{1,3}(?:\.\d+)?)\s*[x×]\s*(\d{1,3}(?:\.\d+)?)(?:\s*(inch(?:es)?\b|in\b|cm\b|mm\b|ft\b|feet\b|meter(?:s)?\b|m\b|["″'′]))?(?![\d.])/gi;
const labeledQuantity = /\b(?:qty|quantity|kuantiti)\s*[:=]\s*(\d{1,4})\b/gi;
const orders = /\b\d{12,24}\b/g;
const quantity = /\b(\d{1,4})\s*(?:pcs?\b|pieces?\b|keping\b|units?\b|sets?\b)/gi;
const normalize = (input: unknown) => String(input ?? '').replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|times);/gi, m => m.toLowerCase().includes('times') ? '×' : ' ').replace(/\u00a0/g, ' ');

function extract(input: unknown) {
  const text = normalize(input);
  const ids = [...new Set(Array.from(text.matchAll(orders), m => m[0]))];
  const sizes = new Map<string, Size>();
  for (const [, w, h, unit] of text.matchAll(dimensions)) {
    const u = unit?.toLowerCase();
    const scale = u === 'cm' ? 1 / 2.54 : u === 'mm' ? 1 / 25.4 :
      ['m', 'meter', 'meters'].includes(u ?? '') ? 100 / 2.54 :
      ['ft', 'feet', "'", '′'].includes(u ?? '') ? 12 : 1;
    const pair = [Number(w) * scale, Number(h) * scale].sort((a, b) => a - b);
    if (pair[0] > 0) sizes.set((u ? 'in:' : 'unknown:') + pair.map(x => x.toFixed(4)).join('x'), { short: pair[0], long: pair[1], unitKnown: Boolean(u) });
  }
  const qty = [...new Set([...text.matchAll(quantity), ...text.matchAll(labeledQuantity)].map(m => Number(m[1])).filter(n => n > 0))];
  return { ids, sizes: [...sizes.values()], qty };
}

export type PreflightCheck = { label: string; expected: string; actual: string; status: 'match' | 'mismatch' | 'review' };
const describeSize = (a: Size) => [a.short, a.long].map(x => Number(x.toFixed(2))).join(' × ') + (a.unitKnown ? ' in' : ' (unit not stated)');
function compare<T>(label: string, expected: T[], actual: T[], display: (item: T) => string, equal: (a: T, b: T) => boolean | undefined): PreflightCheck {
  let status: PreflightCheck['status'] = 'review';
  if (expected.length === 1 && actual.length === 1) { const same = equal(expected[0], actual[0]); if (same !== undefined) status = same ? 'match' : 'mismatch'; }
  return { label, expected: expected.map(display).join(' / ') || 'Not stated', actual: actual.map(display).join(' / ') || 'Not stated', status };
}
export function checkDraftPreflight(task: { title?: string; description?: string; orderId?: string }, printedText: string) {
  const expected = extract([task.title, task.description].filter(Boolean).join('\n'));
  const linked = /^\d{12,24}$/.test(String(task.orderId ?? '')) ? String(task.orderId) : null;
  if (linked) expected.ids = [...new Set([linked, ...expected.ids])];
  const actual = extract(printedText);
  return [
    compare('Order number', expected.ids, actual.ids, String, (a, b) => a === b),
    compare('Product size', expected.sizes, actual.sizes, describeSize, (a, b) => a.unitKnown && b.unitKnown ? Math.abs(a.short - b.short) < .02 && Math.abs(a.long - b.long) < .02 : undefined),
    compare('Quantity', expected.qty, actual.qty, String, (a, b) => a === b),
  ];
}
export function checkDraftImageRatio(task: { title?: string; description?: string }, width: number, height: number): PreflightCheck {
  const { sizes } = extract([task.title, task.description].filter(Boolean).join('\n'));
  const expected = sizes.map(describeSize).join(' / ') || 'Not stated';
  if (sizes.length !== 1 || width <= 0 || height <= 0) {
    return { label: 'Image aspect ratio', expected, actual: width > 0 && height > 0 ? width + ' × ' + height + ' px' : 'Unavailable', status: 'review' };
  }
  const { short, long } = sizes[0];
  const pixelShort = Math.min(width, height);
  const pixelLong = Math.max(width, height);
  return {
    label: 'Image aspect ratio',
    expected,
    actual: width + ' × ' + height + ' px',
    status: Math.abs(pixelShort / pixelLong / (short / long) - 1) <= 0.01 ? 'match' : 'mismatch',
  };
}

// Read only headers, without decoding images or loading the full asset.
// Layout follows the PNG IHDR and JPEG SOF marker specifications.
export function imageHeaderDimensions(buffer: ArrayBuffer): [number, number] | null {
  const b = new DataView(buffer);
  const length = b.byteLength;
  if (length >= 24 && b.getUint32(0) === 0x89504e47 && b.getUint32(4) === 0x0d0a1a0a &&
      b.getUint32(8) === 13 && b.getUint32(12) === 0x49484452) {
    const width = b.getUint32(16), height = b.getUint32(20);
    return width && height ? [width, height] : null;
  }
  if (length < 4 || b.getUint16(0) !== 0xffd8) return null;
  let offset = 2;
  while (offset + 4 <= length) {
    if (b.getUint8(offset++) !== 0xff) return null;
    while (offset < length && b.getUint8(offset) === 0xff) offset++;
    if (offset + 3 > length) return null;
    const marker = b.getUint8(offset++);
    if (marker === 0xd9 || marker === 0xda) return null;
    if (marker === 1 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    const size = b.getUint16(offset);
    if (size < 2 || offset + size > length) return null;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && size >= 8) {
      const width = b.getUint16(offset + 5), height = b.getUint16(offset + 3);
      return width && height ? [width, height] : null;
    }
    offset += size;
  }
  return null;
}
