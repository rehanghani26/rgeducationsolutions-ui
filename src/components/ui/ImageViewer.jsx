import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Download, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { toast } from "react-toastify";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;

function ImageViewerDialog({ image, onClose }) {
  const dialogRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function handleDownload() {
    setIsDownloading(true);
    try {
      const response = await fetch(image.src);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = image.name || "image";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error("Could not download this image. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  }

  const buttonClass = "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-primary)] hover:bg-[var(--surface-2)] disabled:opacity-40";

  return createPortal(
    <dialog ref={dialogRef} data-image-viewer-ignore aria-label="Image viewer" onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto h-[100dvh] max-h-none w-full max-w-none bg-[var(--surface-1)] p-0 text-[var(--text-primary)] backdrop:bg-black/70 sm:h-[90dvh] sm:w-[90vw] sm:rounded-xl">
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] px-4 py-3">
          <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{image.alt || "Image preview"}</h2>
          <div className="flex items-center gap-2">
            <button type="button" className={buttonClass} aria-label="Zoom out" disabled={zoom <= MIN_ZOOM} onClick={() => setZoom((value) => Math.max(MIN_ZOOM, value - 0.25))}><ZoomOut size={18} /></button>
            <span className="w-12 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
            <button type="button" className={buttonClass} aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => setZoom((value) => Math.min(MAX_ZOOM, value + 0.25))}><ZoomIn size={18} /></button>
            <button type="button" className={buttonClass} aria-label="Reset zoom" onClick={() => setZoom(1)}><RotateCcw size={18} /></button>
            <button type="button" className={buttonClass} aria-label="Download image" disabled={isDownloading} onClick={handleDownload}><Download size={18} /></button>
            <button type="button" className={buttonClass} aria-label="Close viewer" onClick={onClose} autoFocus><X size={18} /></button>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 overflow-auto bg-[var(--surface-2)] p-4">
          <img src={image.src} alt={image.alt} className="m-auto block max-w-none object-contain" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }} />
        </div>
      </div>
    </dialog>, document.body,
  );
}

export default function ImageViewer() {
  const [image, setImage] = useState(null);

  useEffect(() => {
    function handleImageClick(event) {
      const target = event.target;
      if (!(target instanceof HTMLImageElement) || !target.currentSrc || !target.naturalWidth) return;
      if (target.closest('button, a, label, [role="button"], [data-image-viewer-ignore]')) return;
      event.preventDefault();
      event.stopPropagation();
      const src = target.currentSrc;
      let name = "image";
      try { name = decodeURIComponent(new URL(src).pathname.split("/").pop()) || name; } catch { /* Use the default filename. */ }
      setImage({ src, alt: target.alt, name });
    }
    document.addEventListener("click", handleImageClick, true);
    return () => document.removeEventListener("click", handleImageClick, true);
  }, []);

  return image ? <ImageViewerDialog image={image} onClose={() => setImage(null)} /> : null;
}
