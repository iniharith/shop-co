"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { checkDraftImageRatio, checkDraftPreflight, imageHeaderDimensions } from "@/lib/draftPreflight";

type TaskInfo = { title?: string; description?: string; orderId?: string };
type DraftFile = { name?: string; tag?: string };

export default function DraftPreflight({ task, files }: { task: TaskInfo; files: DraftFile[] }) {
  const [open, setOpen] = useState(false);
  const [printed, setPrinted] = useState("");
  const [result, setResult] = useState("");
  const [image, setImage] = useState<{ name: string; dimensions: [number, number] | null }>();
  const imageRevision = useRef(0);
  async function readImage(file?: File) {
    const revision = ++imageRevision.current;
    setImage(undefined);
    if (!file) return;
    let dimensions: [number, number] | null = null;
    try { dimensions = imageHeaderDimensions(await file.slice(0, 2 * 1024 * 1024).arrayBuffer()); } catch { /* Corrupt or unreadable. */ }
    if (revision === imageRevision.current) setImage({ name: file.name, dimensions });
  }
  const drafts = files.filter(f => f.tag?.toLowerCase() === "draft").map(f => f.name).filter(Boolean);
  const checks = checkDraftPreflight(task, result);
  const ratio = image?.dimensions && checkDraftImageRatio(task, ...image.dimensions);
  return <div className="space-y-2">
    <Button type="button" size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>Semak Draft</Button>
    {open && <section aria-label="Semak Draft" className="space-y-3 rounded-lg border bg-muted/20 p-3 text-sm">
      <p className="text-muted-foreground">This check uses only this task. Nothing is uploaded or changed.</p>
      <div><span className="font-medium">Drafts tagged on this task: </span>{drafts.length ? drafts.join(", ") : "None. You can still check a local draft."}</div>
      <label className="block space-y-1">
        <span className="font-medium">Check a downloaded JPG or PNG (optional)</span>
        <input type="file" accept="image/jpeg,image/png" className="block w-full text-xs" onChange={e => void readImage(e.target.files?.[0])} />
        <span className="block text-xs text-muted-foreground">Download from this task, then select it here. This compares the shape of the whole image to the task size. Margins, labels and mockups can change the image shape. This does not verify print dimensions or DPI.</span>
      </label>
      {image && <div className="break-words rounded border p-2" role="status">{image.name}: {ratio ? ratio.label + ' ' + (ratio.status === "match" ? "matches the product shape" : ratio.status === "mismatch" ? "differs from the product shape; check the artwork itself" : "needs review") + ' (task: ' + ratio.expected + '; file: ' + ratio.actual + ')' : "Couldn't read image dimensions. Check the file manually."}</div>}
      <label className="block space-y-1">
        <span className="font-medium">Details printed on the draft</span>
        <Textarea value={printed} onChange={e => { setPrinted(e.target.value); setResult(""); }} maxLength={1500} className="min-h-20" placeholder={"Order ID: 123456789012345678\nSize: 8 × 12 inch\nQuantity: 3 pcs"} />
      </label>
      <p className="text-xs text-muted-foreground">Copy these details from the actual draft, not the filename or task brief. The checker does not read text out of an image or measure the PDF trim.</p>
      <Button size="sm" type="button" onClick={() => setResult(printed.trim())} disabled={!printed.trim()}>Bandingkan dengan task</Button>
      {result && <div className="space-y-2" aria-live="polite">{checks.map(check => <div key={check.label} className="rounded border p-2">
        <div className="flex flex-wrap justify-between gap-2 font-medium"><span>{check.label}</span><span>{check.status === "match" ? "Match" : check.status === "mismatch" ? "Mismatch" : "Needs review"}</span></div>
        <div className="break-words text-muted-foreground">Task: {check.expected}<br />Draft: {check.actual}</div>
      </div>)}<p className="text-xs text-muted-foreground">Dimensions ignore portrait/landscape order. Check orientation, artwork, crop and print size separately.</p></div>}
    </section>}
  </div>;
}
