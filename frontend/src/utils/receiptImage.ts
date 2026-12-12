import { supabase } from '@/lib/supabase/client';

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

/**
 * Validates file type & size, and strips EXIF metadata + compresses images via Canvas 2D.
 */
export async function prepareReceiptFile(file: File): Promise<File> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, or PDF receipts are allowed.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Receipt file size must be 10 MB or less.');
  }

  if (file.type === 'application/pdf') {
    return file;
  }

  // Re-draw image onto Canvas 2D to strip EXIF metadata & cap max dimension at 1600px
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = bitmapUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outType, 0.82),
    );
    if (!blob) return file;

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    return new File([blob], cleanName, { type: outType });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadReceipt(params: {
  teamId: string;
  userId: string;
  recordId: string;
  file: File;
}): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured');
  const prepared = await prepareReceiptFile(params.file);
  const path = `${params.teamId}/${params.userId}/${params.recordId}/${Date.now()}-${prepared.name}`;

  const { error } = await supabase.storage.from('receipts').upload(path, prepared, {
    upsert: false,
    contentType: prepared.type,
  });
  if (error) throw error;
  return path;
}

export async function getReceiptSignedUrl(path: string, expiresInSeconds = 120): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.storage
    .from('receipts')
    .createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}
