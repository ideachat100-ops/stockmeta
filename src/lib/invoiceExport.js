"use client";

async function captureCanvas(element) {
  const { default: html2canvas } = await import("html2canvas-pro");
  return html2canvas(element, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
  });
}

export async function generatePdfBlob(element) {
  const [canvas, { jsPDF }] = await Promise.all([
    captureCanvas(element),
    import("jspdf"),
  ]);
  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW = pageW - 16;
  const imgH = (canvas.height * imgW) / canvas.width;
  pdf.addImage(imgData, "PNG", 8, 8, imgW, Math.min(imgH, pageH - 16));
  return pdf.output("blob");
}

export async function generatePngBlob(element) {
  const canvas = await captureCanvas(element);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not generate image"));
    }, "image/png");
  });
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Share a generated PDF or PNG File via Web Share API (mobile/desktop share sheet),
 * or fall back to downloading (+ copying PNG to clipboard on desktop so Ctrl+V works in WhatsApp).
 */
export async function shareGeneratedFile({ element, kind, filenameBase, title, text }) {
  const isPdf = kind === "pdf";
  const mimeType = isPdf ? "application/pdf" : "image/png";
  const filename = `${filenameBase}.${isPdf ? "pdf" : "png"}`;
  const blob = isPdf ? await generatePdfBlob(element) : await generatePngBlob(element);
  const file = new File([blob], filename, { type: mimeType });

  if (typeof navigator !== "undefined" && navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text });
      return "shared";
    } catch (err) {
      if (err?.name === "AbortError") return "cancelled";
      // fall through to download fallback
    }
  }

  let copied = false;
  if (!isPdf && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      copied = true;
    } catch {
      // ignore clipboard permission error
    }
  }

  triggerDownload(blob, filename);
  return copied ? "copied" : "downloaded";
}
