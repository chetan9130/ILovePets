/**
 * Compresses & resizes large images in the browser before uploading so they
 * never hit Vercel's 4.5 MB serverless request payload limit while keeping
 * sharp visual quality (max 1920px on the longest edge).
 */
export async function compressImageForUpload(
  file: File,
  options: { maxBytes?: number; maxDimension?: number } = {}
): Promise<File> {
  const maxBytes = options.maxBytes ?? 3.2 * 1024 * 1024; // 3.2 MB (safe under Vercel's 4.5 MB limit)
  const maxDimension = options.maxDimension ?? 1920;

  // Already small enough and not an animated GIF
  if (file.size <= maxBytes) return file;
  if (file.type === "image/gif") return file;

  return new Promise<File>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        const toBlob = (type: string, quality: number) =>
          new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));

        const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
        let blob: Blob | null = null;
        let outType = "image/jpeg";
        let outExt = "jpg";

        // Try WebP first (best quality/size ratio), fall back to JPEG
        const qualities = [0.88, 0.8, 0.72, 0.62, 0.5];
        for (const q of qualities) {
          const candidate = await toBlob("image/webp", q);
          if (candidate && candidate.type === "image/webp") {
            blob = candidate;
            outType = "image/webp";
            outExt = "webp";
            if (candidate.size <= maxBytes) break;
          } else {
            const jpg = await toBlob("image/jpeg", q);
            if (jpg) {
              blob = jpg;
              outType = "image/jpeg";
              outExt = "jpg";
              if (jpg.size <= maxBytes) break;
            }
          }
        }

        // If still over maxBytes (extremely detailed image), scale down once more
        if (blob && blob.size > maxBytes) {
          canvas.width = Math.max(1, Math.round(width * 0.7));
          canvas.height = Math.max(1, Math.round(height * 0.7));
          const ctx2 = canvas.getContext("2d");
          if (ctx2) {
            ctx2.imageSmoothingEnabled = true;
            ctx2.imageSmoothingQuality = "high";
            ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
            const smaller = await toBlob(outType, 0.75);
            if (smaller) blob = smaller;
          }
        }

        if (!blob) {
          resolve(file);
          return;
        }

        resolve(new File([blob], `${baseName}.${outExt}`, { type: outType, lastModified: Date.now() }));
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}
