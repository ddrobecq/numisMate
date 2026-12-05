import { nativeImage, type NativeImage } from 'electron'
import { ApiError } from '../errors'
import { flattenOnWhite, readImageHeader } from './header'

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
/** Decoding is synchronous in the main process: refuse images whose bitmap would be huge (~200 MB). */
export const MAX_DECODED_PIXELS = 50_000_000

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

function tooLarge(width: number, height: number): ApiError {
  return new ApiError(
    'INVALID_IMAGE',
    `L'image est trop grande (${width} × ${height} pixels) : réduisez-la sous ${MAX_DECODED_PIXELS / 1_000_000} millions de pixels.`
  )
}

function toJpeg(image: NativeImage, quality: number, hasAlpha: boolean): Buffer {
  if (!hasAlpha) return image.toJPEG(quality)
  // JPEG has no transparency: transparent areas would turn black without a white background.
  const flattened = nativeImage.createFromBitmap(flattenOnWhite(image.toBitmap()), image.getSize())
  return flattened.toJPEG(quality)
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
    const header = readImageHeader(bytes)
    if (!header) throw invalidImage()
    if (header.width * header.height > MAX_DECODED_PIXELS) throw tooLarge(header.width, header.height)
    const source = nativeImage.createFromBuffer(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength))
    const size = source.getSize()
    if (source.isEmpty() || size.width === 0 || size.height === 0) throw invalidImage()

    const image = toJpeg(resized(source, FULL_MAX_SIDE), FULL_JPEG_QUALITY, header.hasAlpha)
    const thumbnail = toJpeg(resized(source, THUMB_MAX_SIDE), THUMB_JPEG_QUALITY, header.hasAlpha)
    if (image.length === 0 || thumbnail.length === 0) throw invalidImage()
    return { mimeType: 'image/jpeg', image, thumbnail }
  }
}
