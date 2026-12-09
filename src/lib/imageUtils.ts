/**
 * Compress and resize an image File into a JPEG Blob
 * such that the resulting Blob size does not exceed maxBytes (default 800KB).
 */
export async function compressImageToBlob(
  file: File,
  maxBytes: number = 800 * 1024
): Promise<Blob> {
  const imageUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
      image.src = imageUrl;
    });

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ');
    }

    let width = img.naturalWidth;
    let height = img.naturalHeight;

    const maxInitialDim = 1600;
    if (width > maxInitialDim || height > maxInitialDim) {
      const ratio = Math.min(maxInitialDim / width, maxInitialDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    let quality = 0.85;
    let blob: Blob | null = null;

    for (let attempt = 0; attempt < 12; attempt++) {
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
      );

      if (blob && blob.size <= maxBytes) {
        return blob;
      }

      if (quality > 0.35) {
        quality -= 0.15;
      } else {
        width = Math.max(100, Math.round(width * 0.75));
        height = Math.max(100, Math.round(height * 0.75));
      }
    }

    if (!blob) {
      throw new Error('ไม่สามารถแปลงไฟล์รูปภาพได้');
    }
    return blob;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export function getBlobSizeKB(blob: Blob): number {
  return Math.round(blob.size / 1024);
}
