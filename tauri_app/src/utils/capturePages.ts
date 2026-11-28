import html2canvas from "html2canvas-pro";

export async function capturePages(root: HTMLElement): Promise<string[]> {
  const pages = Array.from(
    root.querySelectorAll<HTMLElement>(".invoice-print-page")
  );
  if (pages.length === 0) throw new Error("No printable pages found.");

  if ((document as any).fonts?.ready) await (document as any).fonts.ready;

  const images: string[] = [];
  for (const el of pages) {
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
    });
    images.push(canvas.toDataURL("image/png"));
  }
  return images;
}