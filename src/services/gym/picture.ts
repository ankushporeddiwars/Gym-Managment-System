/** Makes a photo small enough for a web page and gives it back as "data:image/...". Fails when the file is not a picture. */
export async function readPicture(file: File, maxSide: number, type: 'image/jpeg' | 'image/png' = 'image/jpeg'): Promise<string> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas.toDataURL(type, 0.8);
}
