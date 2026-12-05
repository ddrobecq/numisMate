import { nativeImage, type NativeImage } from 'electron'
import { ApiError } from '../errors'

export interface ProcessedImage {
  mimeType: string
  image: Buffer
  thumbnail: Buffer
}

/** Normalizes uploaded bytes into a stored image + thumbnail. Injected into the banknote service. */
export interface ImageProcessor {
  process(bytes: Uint8Array): ProcessedImage
}

export const FULL_MAX_SIDE = 2400
export const FULL_JPEG_QUALITY = 90
export const THUMB_MAX_SIDE = 400
export const THUMB_JPEG_QUALITY = 80

/** Size that fits within maxSide x maxSide, keeping the ratio; never enlarges. */
export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  const longest = Math.max(width, height)
  if (longest <= maxSide) return { width, height }
  const ratio = maxSide / longest
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio))
  }
}

function invalidImage(): ApiError {
  return new ApiError('INVALID_IMAGE', "L'image est vide ou illisible (formats acceptés : JPEG, PNG).")
}

function resized(image: NativeImage, maxSide: number): NativeImage {
  const size = image.getSize()
  const target = fitWithin(size.width, size.height, maxSide)
  if (target.width === size.width && target.height === size.height) return image
  return image.resize({ ...target, quality: 'best' })
}

/** ImageProcessor backed by Electron's nativeImage (no third-party dependency). */
export const nativeImageProcessor: ImageProcessor = {
  process(bytes) {
    if (bytes.byteLength === 0) throw invalidImage()
    const source = nativeImage.createFromBuffer(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength))
    const size = source.getSize()
    if (source.isEmpty() || size.width === 0 || size.height === 0) throw invalidImage()

    const image = resized(source, FULL_MAX_SIDE).toJPEG(FULL_JPEG_QUALITY)
    const thumbnail = resized(source, THUMB_MAX_SIDE).toJPEG(THUMB_JPEG_QUALITY)
    if (image.length === 0 || thumbnail.length === 0) throw invalidImage()
    return { mimeType: 'image/jpeg', image, thumbnail }
  }
}
