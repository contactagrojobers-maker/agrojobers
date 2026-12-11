// Réduit une photo à 800 px max, en WebP (environ 100 Ko).
export async function compress(file) {
  if (!file || !file.size) return null;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise(r => canvas.toBlob(b => r(b), 'image/webp', 0.8));
}
