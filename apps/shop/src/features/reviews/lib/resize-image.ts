/** Longest side of a review photo after resizing, in px. */
const REVIEW_PHOTO_SIZE = 480;
/** Files larger than this are refused before decoding (bytes). */
const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The file is not an image the browser can read"));
    image.src = src;
  });
}

/**
 * Shrinks a photo in the browser to a small JPEG data URL (longest side `size` px), so reviews can
 * keep photos without uploading the original file.
 */
export async function resizeImage(
  file: File,
  size = REVIEW_PHOTO_SIZE,
  quality = 0.72
): Promise<string> {
  if (!file.type.startsWith("image/") || file.size > MAX_PHOTO_BYTES)
    throw new Error("Unsupported file");
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
