// Réduit une photo à 800 px max (ou `max`) (WebP, repli JPEG), en la redressant, pour un poids d'environ 100 Ko.
// Refuse proprement un fichier illisible au lieu d'envoyer une image trop lourde.
export async function compress(file, max = 800) {
  if (!file || !file.size) return null;
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error('Cette image ne peut pas être lue. Choisissez une photo JPEG, PNG ou WebP.'); }
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const toBlob = (type, q) => new Promise(r => canvas.toBlob(b => r(b), type, q));
  for (const [type, q] of [['image/webp', 0.8], ['image/webp', 0.6], ['image/jpeg', 0.7], ['image/jpeg', 0.5]]) {
    const blob = await toBlob(type, q);
    if (blob && blob.type === type && blob.size <= 900 * 1024) return blob;
  }
  throw new Error('Image trop lourde. Choisissez une autre photo.');
}
