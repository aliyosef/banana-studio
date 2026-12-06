/** Image types Gemini accepts as reference inputs (mirrors the backend allow-list). */
export const REFERENCE_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
];

const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

/** Read a File as a base64 string (without the `data:` URI prefix). */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') return reject(new Error('Unexpected reader result'));
      resolve(result.replace(/^data:[^,]+,/, ''));
    };
    reader.onerror = () => reject(reader.error ?? new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

/** Best-effort file extension for an uploaded image (from MIME, falling back to the name). */
export function imageExt(file: File): string {
  const fromMime = MIME_EXT[file.type];
  if (fromMime) return fromMime;
  const fromName = file.name.split('.').pop()?.toLowerCase();
  return fromName && fromName.length <= 5 ? fromName : 'png';
}

export const isReferenceImage = (file: File) => REFERENCE_IMAGE_TYPES.includes(file.type);
