import { beforeEach, describe, expect, it, vi } from 'vitest'
import { expectApiError } from '../db/test-utils'

interface FakeImage {
  width: number
  height: number
  label: string
}

const createFromBuffer = vi.fn<(buffer: Buffer) => unknown>()

vi.mock('electron', () => ({ nativeImage: { createFromBuffer: (buffer: Buffer) => createFromBuffer(buffer) } }))

/** Minimal NativeImage stand-in: records resizes and encodes "label@WxH/quality". */
function fakeNativeImage({ width, height, label }: FakeImage): unknown {
  return {
    isEmpty: () => width === 0 || height === 0,
    getSize: () => ({ width, height }),
    resize: (options: { width: number; height: number }) =>
      fakeNativeImage({ width: options.width, height: options.height, label }),
    toJPEG: (quality: number) => Buffer.from(`${label}@${width}x${height}/q${quality}`)
  }
}

const { fitWithin, nativeImageProcessor } = await import('./process')

beforeEach(() => createFromBuffer.mockReset())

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
    const result = nativeImageProcessor.process(new Uint8Array([1, 2, 3]))
    expect(result.mimeType).toBe('image/jpeg')
    expect(result.image.toString()).toBe('img@2400x1200/q90')
    expect(result.thumbnail.toString()).toBe('img@400x200/q80')
    expect([...(createFromBuffer.mock.calls[0]?.[0] ?? [])]).toEqual([1, 2, 3])
  })

  it('does not enlarge small images', () => {
    createFromBuffer.mockReturnValue(fakeNativeImage({ width: 300, height: 200, label: 'small' }))
    const result = nativeImageProcessor.process(new Uint8Array([1]))
    expect(result.image.toString()).toBe('small@300x200/q90')
    expect(result.thumbnail.toString()).toBe('small@300x200/q80')
  })

  it('rejects empty bytes without decoding', () => {
    expectApiError(() => nativeImageProcessor.process(new Uint8Array()), 'INVALID_IMAGE')
    expect(createFromBuffer).not.toHaveBeenCalled()
  })

  it('rejects unreadable images', () => {
    createFromBuffer.mockReturnValue(fakeNativeImage({ width: 0, height: 0, label: 'bad' }))
    expect(expectApiError(() => nativeImageProcessor.process(new Uint8Array([9])), 'INVALID_IMAGE')).toMatch(/illisible/)
  })
})
