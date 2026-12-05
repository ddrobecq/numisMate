/** Format and pixel size read from the file header, without decoding the image. */
export interface ImageHeader {
  format: 'png' | 'jpeg'
  width: number
  height: number
  /** PNG with an alpha channel or a tRNS chunk (transparent areas). */
  hasAlpha: boolean
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

function readPng(bytes: Uint8Array, view: DataView): ImageHeader | null {
  // Signature (8) + IHDR length (4) + "IHDR" (4) + width (4) + height (4) + bit depth (1) + color type (1)
  if (bytes.length < 26 || !PNG_SIGNATURE.every((b, i) => bytes[i] === b)) return null
  const width = view.getUint32(16)
  const height = view.getUint32(20)
  const colorType = bytes[25]
  let hasAlpha = colorType === 4 || colorType === 6
  // A tRNS chunk before IDAT also makes some pixels transparent.
  let offset = 8
  while (!hasAlpha && offset + 8 <= bytes.length) {
    const length = view.getUint32(offset)
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
    if (type === 'tRNS') hasAlpha = true
    if (type === 'IDAT' || type === 'IEND') break
    offset += 12 + length
  }
  return { format: 'png', width, height, hasAlpha }
}

function isStartOfFrame(marker: number): boolean {
  // SOF0..SOF15, excluding DHT (C4), JPG (C8) and DAC (CC).
  return marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
}

function readJpeg(bytes: Uint8Array, view: DataView): ImageHeader | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  let offset = 2
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return null
    const marker = bytes[offset + 1] ?? 0
    if (marker === 0xff) {
      offset += 1 // fill byte
      continue
    }
    const length = view.getUint16(offset + 2)
    if (isStartOfFrame(marker)) {
      // Segment: length (2) + precision (1) + height (2) + width (2)
      if (offset + 9 > bytes.length) return null
      return { format: 'jpeg', height: view.getUint16(offset + 5), width: view.getUint16(offset + 7), hasAlpha: false }
    }
    if (length < 2) return null
    offset += 2 + length
  }
  return null
}

/** Reads a PNG or JPEG header; null for any other or truncated content. */
export function readImageHeader(bytes: Uint8Array): ImageHeader | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  return readPng(bytes, view) ?? readJpeg(bytes, view)
}

/**
 * Composites a BGRA bitmap onto a white background, in place.
 * Electron bitmaps use premultiplied alpha, so white compositing is `c + (255 - a)`.
 */
export function flattenOnWhite(bgra: Buffer): Buffer {
  for (let i = 0; i + 3 < bgra.length; i += 4) {
    const background = 255 - (bgra[i + 3] ?? 255)
    for (let c = 0; c < 3; c++) bgra[i + c] = Math.min(255, (bgra[i + c] ?? 0) + background)
    bgra[i + 3] = 255
  }
  return bgra
}
