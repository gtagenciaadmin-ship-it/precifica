// Reduz a foto tirada pelo celular antes do envio: lado maior até 1280px,
// JPEG com qualidade 80%. Economiza espaço do armazenamento e de dados móveis.
export async function comprimirImagem(arquivo: File, maxLado = 1280, qualidade = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);

  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('Seu navegador não conseguiu processar a foto.');
  contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Não foi possível processar a foto.'))),
      'image/jpeg',
      qualidade,
    );
  });
}
