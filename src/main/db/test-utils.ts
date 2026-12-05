import { resolve } from 'node:path'
import { ApiError } from '../errors'
import type { ImageProcessor } from '../images/process'
import { openDatabase, type DatabaseHandle } from './client'

/** In-memory database with migrations applied (reference data seeded only when asked). */
export function openTestDatabase(seed = false): DatabaseHandle {
  return openDatabase({ filename: ':memory:', migrationsFolder: resolve('drizzle'), seed })
}

/** Stand-in for nativeImage (unavailable under Vitest): tags bytes so tests can tell variants apart. */
export const fakeImageProcessor: ImageProcessor = {
  process(bytes) {
    if (bytes.byteLength === 0) throw new ApiError('INVALID_IMAGE', 'Image vide')
    const content = Buffer.from(bytes).toString('utf8')
    return {
      mimeType: 'image/jpeg',
      image: Buffer.from(`full:${content}`),
      thumbnail: Buffer.from(`thumb:${content}`)
    }
  }
}

export const bytesOf = (text: string): Uint8Array => new Uint8Array(Buffer.from(text))

/** Asserts that `fn` throws an ApiError with the given code; returns its message. */
export function expectApiError(fn: () => unknown, code: ApiError['code']): string {
  try {
    fn()
  } catch (error) {
    if (error instanceof ApiError && error.code === code) return error.message
    throw new Error(`Expected ApiError ${code}, got ${String(error)}`, { cause: error })
  }
  throw new Error(`Expected ApiError ${code}, nothing was thrown`)
}
