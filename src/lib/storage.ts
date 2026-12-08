import { isSupabaseConfigured, supabase } from './supabase.ts';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_STORAGE_BYTES = 2 * 1024 * 1024;
const MAX_INLINE_BYTES = 280_000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadLearnerAvatar(userId: string, file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please upload a PNG, JPEG, or WEBP image.');
  }

  if (isSupabaseConfigured && supabase) {
    if (file.size > MAX_STORAGE_BYTES) {
      throw new Error('Please choose an image smaller than 2MB.');
    }
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const objectPath = `${userId}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('profile-pictures')
      .upload(objectPath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(uploadError.message || 'Unable to upload profile picture to storage.');
    }

    const { data } = supabase.storage.from('profile-pictures').getPublicUrl(objectPath);
    if (!data?.publicUrl) {
      throw new Error('Profile picture uploaded, but public URL could not be resolved.');
    }
    return data.publicUrl;
  }

  if (file.size > MAX_INLINE_BYTES) {
    throw new Error('Please choose an image smaller than 280KB.');
  }
  return readFileAsDataUrl(file);
}

export async function getSignedStorageUrl(
  bucket: 'learning-materials' | 'certificates',
  objectPath: string,
  expiresInSeconds = 300
): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase Storage is not configured.');
  }
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(objectPath, expiresInSeconds);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to create signed file URL.');
  }
  return data.signedUrl;
}
