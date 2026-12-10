import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkDraftPreflight, checkDraftImageRatio, imageHeaderDimensions } from '../src/lib/draftPreflight.ts';

const task = { title: 'AKC | 08 DEC 26 | KC sample (1) | 123456789012345678', description: 'Size: 18 × 24 in | 3 pcs' };
const draft = 'Order ID: 123456789012345678\nSize: 60.96 x 45.72 cm\n3 keping';
const statuses = (task, text) => checkDraftPreflight(task, text).map(row => row.status);
test('matches long order IDs without rounding, converted sizes and quantity', () => {
  assert.deepEqual(statuses(task, draft), ['match', 'match', 'match']);
  assert.deepEqual(statuses(task, '123456789012345678 | 1.5 x 2 ft | Qty: 3'), ['match', 'match', 'match']);
});
test('reports distinct mismatch for each field', () => {
  assert.deepEqual(statuses(task, '123456789012345679 | 20 × 28 inch | 4 pieces'), ['mismatch', 'mismatch', 'mismatch']);
});
test('never marks ambiguous or missing fields as match', () => {
  assert.deepEqual(statuses(task, '123456789012345678 or 123456789012345679 | 18x24, 12x18'), ['review', 'review', 'review']);
  assert.deepEqual(statuses({ ...task, orderId: '123456789012345679' }, draft), ['review', 'match', 'match']);
  assert.deepEqual(statuses({ title: 'One photo (1)' }, draft), ['review', 'review', 'review']);
});
test('reads image header dimensions and refuses truncated or invalid headers', () => {
  const png = Uint8Array.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,13,0x49,0x48,0x44,0x52,0,0,0x1c,0x20,0,0,0x25,0x80]).buffer;
  const jpeg = Uint8Array.from([0xff,0xd8,0xff,0xe0,0,4,0,0,0xff,0xc2,0,8,8,0x01,0x2c,0,0xe1,3]).buffer;
  assert.deepEqual(imageHeaderDimensions(png), [7200, 9600]);
  assert.deepEqual(imageHeaderDimensions(jpeg), [225, 300]);
  for (const bad of [png.slice(0,23), jpeg.slice(0,-1), new ArrayBuffer(16)]) assert.equal(imageHeaderDimensions(bad), null);
  assert.equal(checkDraftImageRatio(task, 9600, 7200).status, 'match');
  assert.equal(checkDraftImageRatio(task, 9600, 9600).status, 'mismatch');
  assert.equal(checkDraftImageRatio({ title: 'Unknown' }, 9600, 9600).status, 'review');
});
test('requires explicit units for physical size comparisons', () => { assert.equal(statuses(task, 'Size: 18x24')[1], 'review'); assert.equal(checkDraftImageRatio({title:'18x24'}, 7200, 9600).status, 'match'); });
