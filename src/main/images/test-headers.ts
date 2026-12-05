/** Builds minimal PNG / JPEG headers for tests (enough for readImageHeader, not decodable). */

function chunk(type: string, data: number[]): number[] {
  const length = [(data.length >>> 24) & 255, (data.length >>> 16) & 255, (data.length >>> 8) & 255, data.length & 255]
  return [...length, ...Buffer.from(type), ...data, 0, 0, 0, 0]
}

const u32 = (n: number): number[] => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const u16 = (n: number): number[] => [(n >>> 8) & 255, n & 255]

export function pngHeader(width: number, height: number, colorType: number, withTrns = false): Uint8Array {
  const ihdr = chunk('IHDR', [...u32(width), ...u32(height), 8, colorType, 0, 0, 0])
  const trns = withTrns ? chunk('tRNS', [0]) : []
  return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...ihdr, ...trns, ...chunk('IDAT', [0])])
}

export function jpegHeader(width: number, height: number): Uint8Array {
  const app0 = [0xff, 0xe0, ...u16(16), ...Buffer.from('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]
  const sof0 = [0xff, 0xc0, ...u16(17), 8, ...u16(height), ...u16(width), 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof0, 0xff, 0xd9])
}
