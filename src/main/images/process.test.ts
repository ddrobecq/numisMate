import { beforeEach, describe, expect, it, vi } from 'vitest'
import { expectApiError } from '../db/test-utils'
import { jpegHeader, pngHeader } from './test-headers'

interface FakeImage {
  width: number
  height: number
  label: string
}

const createFromBuffer = vi.fn<(buffer: Buffer) => unknown>()
const createFromBitmap = vi.fn<(bitmap: Buffer, size: { width: number; height: number }) => unknown>()

vi.mock('electron', () => ({
  nativeImage: {
    createFromBuffer: (buffer: Buffer) => createFromBuffer(buffer),
    createFromBitmap: (bitmap: Buffer, size: { width: number; height: number }) => createFromBitmap(bitmap, size)
  }
}))

/** Minimal NativeImage stand-in: records resizes and encodes "label@WxH/quality". */
function fakeNativeImage({ width, height, label }: FakeImage): unknown {
  return {
    isEmpty: () => width === 0 || height === 0,
    getSize: () => ({ width, height }),
    resize: (options: { width: number; height: number }) =>
      fakeNativeImage({ width: options.width, height: options.height, label }),
    toJPEG: (quality: number) => Buffer.from(`${label}@${width}x${height}/q${quality}`),
    toBitmap: () => Buffer.from([0, 0, 0, 0])
  }
}

const { fitWithin, nativeImageProcessor } = await import('./process')

beforeEach(() => {
  createFromBuffer.mockReset()
  createFromBitmap.mockReset()
})

describe('fitWithin', () => {
  it('keeps images that already fit', () => {
    expect(fitWithin(800, 600, 2400)).toEqual({ width: 800, height: 600 })
    expect(fitWithin(400, 400, 400)).toEqual({ width: 400, height: 400 })
  })

  it('shrinks the longest side and keeps the ratio', () => {
    expect(fitWithin(4800, 2400, 2400)).toEqual({ width: 2400, height: 1200 })
    expect(fitWithin(1000, 3000, 400)).toEqual({ width: 133, height: 400 })
    expect(fitWithin(10000, 10, 400)).toEqual({ width: 400, height: 1 })
  })
})

describe('nativeImageProcessor', () => {
  it('re-encodes a large image to JPEG 90 (2400 px) and a 400 px JPEG 80 thumbnail', () => {
    createFromBuffer.mockReturnValue(fakeNativeImage({ width: 6000, height: 3000, label: 'img' }))
    const bytes = jpegHeader(6000, 3000)
    const result = nativeImageProcessor.process(bytes)
    expect(result.mimeType).toBe('image/jpeg')
    expect(result.image.toString()).toBe('img@2400x1200/q90')
    expect(result.thumbnail.toString()).toBe('img@400x200/q80')
    expect([...(createFromBuffer.mock.calls[0]?.[0] ?? [])]).toEqual([...bytes])
    expect(createFromBitmap).not.toHaveBeenCalled()
  })

  it('does not enlarge small images', () => {
    createFromBuffer.mockReturnValue(fakeNativeImage({ width: 300, height: 200, label: 'small' }))
    const result = nativeImageProcessor.process(jpegHeader(300, 200))
    expect(result.image.toString()).toBe('small@300x200/q90')
    expect(result.thumbnail.toString()).toBe('small@300x200/q80')
  })

  it('rejects empty bytes without decoding', () => {
    expectApiError(() => nativeImageProcessor.process(new Uint8Array()), 'INVALID_IMAGE')
    expect(createFromBuffer).not.toHaveBeenCalled()
  })

  it('rejects unreadable images', () => {
    createFromBuffer.mockReturnValue(fakeNativeImage({ width: 0, height: 0, label: 'bad' }))
    expect(expectApiError(() => nativeImageProcessor.process(jpegHeader(10, 10)), 'INVALID_IMAGE')).toMatch(/illisible/)
  })

  it('rejects other formats without decoding', () => {
    expectApiError(() => nativeImageProcessor.process(new Uint8Array(Buffer.from('GIF89a......'))), 'INVALID_IMAGE')
    expect(createFromBuffer).not.toHaveBeenCalled()
  })

  it('rejects images too large to decode safely, before decoding', () => {
    const message = expectApiError(() => nativeImageProcessor.process(pngHeader(30000, 30000, 2)), 'INVALID_IMAGE')
    expect(message).toMatch(/trop grande/)
    expect(createFromBuffer).not.toHaveBeenCalled()
  })

  it('flattens transparent PNGs onto white before JPEG encoding', () => {
    createFromBuffer.mockReturnValue(fakeNativeImage({ width: 300, height: 200, label: 'png' }))
    createFromBitmap.mockImplementation((_bitmap, size) => fakeNativeImage({ ...size, label: 'flat' }))
    const result = nativeImageProcessor.process(pngHeader(300, 200, 6))
    expect(result.image.toString()).toBe('flat@300x200/q90')
    expect([...(createFromBitmap.mock.calls[0]?.[0] ?? [])]).toEqual([255, 255, 255, 255])
  })
})
