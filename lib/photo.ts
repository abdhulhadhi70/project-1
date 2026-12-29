"use client";
// Prepares a photo in the browser before it is uploaded:
//   - turned the right way up (phones store rotation as metadata),
//   - resized to 1400 px and 600 px on the long side, to keep pages quick and
//     stay inside the free storage and data limits,
//   - re-encoded, which drops all metadata, location included.
// Only these small files ever leave the phone.

export type PreparedPhoto = { full: Blob; small: Blob };

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This file isn't a photo we can read. Use a JPEG, PNG, WebP or HEIC photo from your camera.");
  }
}

function render(img: ImageBitmap, maxSide: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  // Older iPhones can't make WebP and hand back a PNG, which is far bigger.
  return new Promise((resolve, reject) => {
    const done = (b: Blob | null) => (b ? resolve(b) : reject(new Error("Couldn't prepare the photo.")));
    canvas.toBlob((b) => (b?.type === "image/webp" ? done(b) : canvas.toBlob(done, "image/jpeg", 0.82)), "image/webp", 0.8);
  });
}

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (file.size > 25 * 1024 * 1024) throw new Error("That photo is over 25 MB. Choose a smaller one.");
  const img = await decode(file);
  const [full, small] = await Promise.all([render(img, 1400), render(img, 600)]);
  img.close();
  return { full, small };
}
