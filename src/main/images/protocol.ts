import { protocol } from 'electron'
import { and, eq } from 'drizzle-orm'
import { IMAGE_PROTOCOL, type BanknoteSide, type ImageVariant } from '@shared/api'
import type { AppDatabase } from '../db/client'
import { banknoteImages } from '../db/schema'
import { ApiError } from '../errors'

/** Must be called before app 'ready'. */
export function registerImageScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: IMAGE_PROTOCOL, privileges: { standard: true, secure: true, supportFetchAPI: true } }
  ])
}

export interface ImageRequest {
  banknoteId: number
  side: BanknoteSide
  variant: ImageVariant
}

/** Parses numis-image://banknote/{id}/{front|back}?variant=full|thumb (the `v` cache buster is ignored). */
export function parseImageUrl(url: string): ImageRequest | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (parsed.protocol !== `${IMAGE_PROTOCOL}:` || parsed.hostname !== 'banknote') return null

  const match = /^\/(\d{1,15})\/(front|back)\/?$/.exec(parsed.pathname)
  if (!match?.[1] || !match[2]) return null
  const banknoteId = Number(match[1])
  if (!Number.isSafeInteger(banknoteId) || banknoteId <= 0) return null

  const variant = parsed.searchParams.get('variant') ?? 'full'
  if (variant !== 'full' && variant !== 'thumb') return null
  return { banknoteId, side: match[2] as BanknoteSide, variant }
}

/**
 * Looks up the bytes behind an image URL. Returns null when the image does not exist;
 * throws a VALIDATION ApiError when the URL is malformed. Reads a single BLOB column.
 */
export function resolveImageRequest(db: AppDatabase, url: string): { mimeType: string; bytes: Buffer } | null {
  const request = parseImageUrl(url)
  if (!request) throw new ApiError('VALIDATION', `URL d'image invalide : ${url}`)

  const column = request.variant === 'thumb' ? banknoteImages.thumbnail : banknoteImages.image
  const row = db
    .select({ mimeType: banknoteImages.mimeType, bytes: column })
    .from(banknoteImages)
    .where(and(eq(banknoteImages.banknoteId, request.banknoteId), eq(banknoteImages.side, request.side)))
    .get()
  return row ?? null
}

/** Builds the HTTP-like response for an image URL (exported for tests). */
export function handleImageRequest(db: AppDatabase, url: string): Response {
  let image: ReturnType<typeof resolveImageRequest>
  try {
    image = resolveImageRequest(db, url)
  } catch (error) {
    if (error instanceof ApiError) return new Response('Bad Request', { status: 400 })
    console.error('Unable to serve image', error)
    return new Response('Internal Server Error', { status: 500 })
  }
  if (!image) return new Response('Not Found', { status: 404 })
  return new Response(new Uint8Array(image.bytes), {
    status: 200,
    headers: { 'Content-Type': image.mimeType, 'Cache-Control': 'no-cache' }
  })
}

/** Serves numis-image://banknote/{id}/{front|back}?variant=full|thumb from the banknote_image table. */
export function registerImageProtocol(db: AppDatabase): void {
  protocol.handle(IMAGE_PROTOCOL, (request) => handleImageRequest(db, request.url))
}
