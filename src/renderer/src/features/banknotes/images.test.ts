import { describe, expect, it } from 'vitest'
import { buildImagesInput, isAcceptedImage, UNCHANGED_SLOTS } from './images'

describe('buildImagesInput', () => {
  it('omits unchanged sides', async () => {
    expect(await buildImagesInput(UNCHANGED_SLOTS, { front: true, back: true })).toEqual({})
  })

  it('sends null to delete an existing image only', async () => {
    const slots = { front: { kind: 'removed' as const }, back: { kind: 'removed' as const } }
    expect(await buildImagesInput(slots, { front: true, back: false })).toEqual({ front: null })
  })

  it('reads the bytes of new files', async () => {
    const file = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })
    const input = await buildImagesInput({ front: { kind: 'unchanged' }, back: { kind: 'new', file, previewUrl: 'blob:x' } })
    expect(input.front).toBeUndefined()
    expect(input.back).toBeInstanceOf(Uint8Array)
    expect(Array.from(input.back ?? [])).toEqual([1, 2, 3])
  })
})

describe('isAcceptedImage', () => {
  it('accepts JPEG and PNG only', () => {
    expect(isAcceptedImage({ type: 'image/jpeg' })).toBe(true)
    expect(isAcceptedImage({ type: 'image/png' })).toBe(true)
    expect(isAcceptedImage({ type: 'image/gif' })).toBe(false)
  })
})
