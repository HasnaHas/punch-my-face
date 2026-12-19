import type { ValidationResult } from '../types';

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_EXTENSIONS = ['.jpeg', '.jpg', '.png', '.webp'];

export const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MIN_IMAGE_DIMENSION = 120; // px
export const MAX_IMAGE_DIMENSION = 6000; // px

export function validateImageMimeAndSize(file: File): ValidationResult {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = (ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type);

  if (!hasAllowedMime && !hasAllowedExt) {
    return {
      valid: false,
      error: 'Unsupported format. Please upload a JPEG, JPG, PNG, or WEBP image.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'That file appears to be empty. Please pick another image.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image is too large. Maximum allowed size is 8 MB.',
    };
  }

  return { valid: true };
}

export function validateImageDimensions(file: File): Promise<ValidationResult> {
  const baseCheck = validateImageMimeAndSize(file);
  if (!baseCheck.valid) {
    return Promise.resolve(baseCheck);
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const { naturalWidth: width, naturalHeight: height } = img;
      URL.revokeObjectURL(objectUrl);

      if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
        resolve({
          valid: false,
          error: `Image is too small (${width}×${height}). Minimum size is ${MIN_IMAGE_DIMENSION}×${MIN_IMAGE_DIMENSION} px.`,
        });
        return;
      }

      if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
        resolve({
          valid: false,
          error: `Image resolution is too large (${width}×${height}). Maximum is ${MAX_IMAGE_DIMENSION}×${MAX_IMAGE_DIMENSION} px.`,
        });
        return;
      }

      resolve({ valid: true, width, height });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        valid: false,
        error: 'Could not read image file. It may be corrupted.',
      });
    };

    img.src = objectUrl;
  });
}

export function sanitizeDisplayName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').slice(0, 60);
}

export function sanitizeFileName(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-');
  return cleaned.slice(0, 100) || 'photo.jpg';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
