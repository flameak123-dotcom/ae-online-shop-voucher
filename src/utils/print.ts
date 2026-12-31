import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

/**
 * Wait until all <img> elements inside a container are completely loaded.
 */
async function waitForImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
      });
    }),
  );
}

/**
 * Capture an unscaled 210mm × 297mm A4 DOM node (794px × 1122px at 96dpi)
 * using the browser's own SVG foreignObject renderer (preserves Myanmar Unicode
 * ligatures and Tailwind v4 oklch colors), and save it as an exact A4 portrait PDF.
 */
export async function downloadVoucherPdf(
  sheetElement: HTMLElement,
  voucherNo: string,
): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  await waitForImages(sheetElement);

  let dataUrl: string;
  try {
    dataUrl = await toPng(sheetElement, {
      pixelRatio: 2.2,
      backgroundColor: '#ffffff',
      width: 794,
      height: 1122,
      cacheBust: false,
      skipFonts: false,
    });
  } catch {
    dataUrl = await toPng(sheetElement, {
      pixelRatio: 2.2,
      backgroundColor: '#ffffff',
      width: 794,
      height: 1122,
      cacheBust: false,
      skipFonts: true,
    });
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  const safeName = (voucherNo || 'voucher').replace(/[^a-zA-Z0-9_-]/g, '-');
  pdf.save(`${safeName}.pdf`);
}
