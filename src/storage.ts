import { supabase } from './supabase';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp'
]);
const MAX_IMAGE_DIMENSION = 2400;
const WEBP_QUALITY = 0.82;

async function optimizeImage(file: File): Promise<File> {
  if (file.type === 'image/gif' || file.type === 'image/avif') {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Não foi possível preparar a imagem neste navegador.');
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error('Não foi possível converter a imagem para WebP.')),
        'image/webp',
        WEBP_QUALITY
      );
    });

    const originalName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${originalName}.webp`, {
      type: 'image/webp',
      lastModified: file.lastModified
    });
  } finally {
    bitmap.close();
  }
}

export async function uploadImage(file: File, folder: string) {
  if (!supabase) throw new Error('Supabase não está configurado.');
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Formato de imagem não suportado. Envie JPG, PNG, WebP, GIF ou AVIF.');
  }
  if (file.size > MAX_IMAGE_SIZE) throw new Error('A imagem ultrapassa o limite de 10 MB.');

  let preparedFile = file;
  try {
    preparedFile = await optimizeImage(file);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Não foi possível preparar a imagem.');
  }
  if (preparedFile.size > MAX_IMAGE_SIZE) throw new Error('A imagem preparada ultrapassa o limite de 10 MB.');

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error('Entre com uma conta autorizada antes de enviar imagens.');

  const response = await fetch('/api/media/presign', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ folder, contentType: preparedFile.type, size: preparedFile.size })
  });
  const result = await response.json() as { uploadUrl?: string; publicUrl?: string; error?: string };
  if (!response.ok) throw new Error(result.error || 'Não foi possível preparar o envio da imagem.');
  if (!result.uploadUrl || !result.publicUrl) throw new Error('O serviço de imagens retornou uma resposta incompleta.');

  const uploadResponse = await fetch(result.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': preparedFile.type },
    body: preparedFile
  });
  if (!uploadResponse.ok) throw new Error(`Não foi possível enviar a imagem ao Cloudflare R2 (HTTP ${uploadResponse.status}).`);

  return result.publicUrl;
}
