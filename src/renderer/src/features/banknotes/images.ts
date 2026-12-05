import type { BanknoteImagesInput, BanknoteSide } from '@shared/api'

/** State of one photo slot in the form. */
export type ImageSlot =
  | { kind: 'unchanged' }
  | { kind: 'removed' }
  | { kind: 'new'; file: Blob; previewUrl: string }

export type ImageSlots = Record<BanknoteSide, ImageSlot>

export const UNCHANGED_SLOTS: ImageSlots = { front: { kind: 'unchanged' }, back: { kind: 'unchanged' } }

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png'] as const
export const ACCEPTED_IMAGE_ATTRIBUTE = ACCEPTED_IMAGE_TYPES.join(',')

export function isAcceptedImage(file: { type: string }): boolean {
  return (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)
}

/**
 * Builds the images argument of create/update:
 * absent key = keep, null = delete, bytes = replace.
 * `existing` tells which sides currently have an image, so that removing a missing image sends nothing.
 */
export async function buildImagesInput(
  slots: ImageSlots,
  existing: Record<BanknoteSide, boolean> = { front: false, back: false }
): Promise<BanknoteImagesInput> {
  const input: BanknoteImagesInput = {}
  for (const side of ['front', 'back'] as const) {
    const slot = slots[side]
    if (slot.kind === 'removed' && existing[side]) input[side] = null
    else if (slot.kind === 'new') input[side] = new Uint8Array(await slot.file.arrayBuffer())
  }
  return input
}
