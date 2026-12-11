const MAX_INPUT_BYTES = 15 * 1024 * 1024;
const MAX_WIDTH_PX = 1600;
const OUTPUT_QUALITY = 0.8;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image file.'));
    };

    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Validates an image file (image/*, <=15 MB), resizes it via Canvas to a
 * maximum width of 1600px, and exports WebP (quality 0.80) with JPEG fallback.
 */
export async function compressPropertyPhoto(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files are supported.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image size must be 15 MB or smaller.');
  }

  const img = await loadImage(file);
  const scale = img.width > MAX_WIDTH_PX ? MAX_WIDTH_PX / img.width : 1;
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'property-photo';

  const webpBlob = await canvasToBlob(canvas, 'image/webp', OUTPUT_QUALITY);
  if (webpBlob && webpBlob.type === 'image/webp') {
    return new File([webpBlob], `${baseName}.webp`, { type: 'image/webp' });
  }

  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', OUTPUT_QUALITY);
  if (jpegBlob) {
    return new File([jpegBlob], `${baseName}.jpg`, { type: 'image/jpeg' });
  }

  throw new Error('Failed to compress image.');
}
