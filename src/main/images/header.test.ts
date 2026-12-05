import { describe, expect, it } from 'vitest'
import { flattenOnWhite, readImageHeader } from './header'
import { jpegHeader, pngHeader } from './test-headers'

describe('readImageHeader', () => {
  it('reads PNG size and alpha from IHDR', () => {
    expect(readImageHeader(pngHeader(640, 480, 2))).toEqual({ format: 'png', width: 640, height: 480, hasAlpha: false })
    expect(readImageHeader(pngHeader(10, 20, 6))?.hasAlpha).toBe(true)
  })

  it('detects PNG transparency declared by a tRNS chunk', () => {
    expect(readImageHeader(pngHeader(10, 20, 3, true))?.hasAlpha).toBe(true)
  })

  it('reads JPEG size from the start-of-frame segment, skipping other segments', () => {
    expect(readImageHeader(jpegHeader(3000, 1500))).toEqual({ format: 'jpeg', width: 3000, height: 1500, hasAlpha: false })
  })

  it('returns null for other or truncated content', () => {
    expect(readImageHeader(new Uint8Array([1, 2, 3]))).toBeNull()
    expect(readImageHeader(new Uint8Array(Buffer.from('GIF89a......')))).toBeNull()
    expect(readImageHeader(jpegHeader(100, 100).subarray(0, 12))).toBeNull()
  })
})

describe('flattenOnWhite', () => {
  it('turns transparent pixels white and keeps opaque ones', () => {
    // BGRA premultiplied: transparent, opaque red, half-transparent black
    const bitmap = Buffer.from([0, 0, 0, 0, 0, 0, 255, 255, 0, 0, 0, 128])
    expect([...flattenOnWhite(bitmap)]).toEqual([255, 255, 255, 255, 0, 0, 255, 255, 127, 127, 127, 255])
  })
})
