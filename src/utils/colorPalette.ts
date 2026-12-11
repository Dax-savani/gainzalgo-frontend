import { normalizeHexColor } from './chartPreferencesValidation';

/**
 * Deduplicate hex colors for React palette rendering.
 * Equivalent values (#2ee6a8 / #2EE6A8) collapse to one normalized entry.
 * Preserves first-seen order.
 */
export function dedupeHexPalette(
  colors: readonly string[],
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of colors) {
    if (typeof raw !== 'string' || raw.trim() === '') {
      continue;
    }
    const normalized = normalizeHexColor(raw.trim());
    if (seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    result.push(normalized);
  }

  return result;
}

/**
 * Builds a renderable palette from presets plus optional selected / custom
 * colors, without duplicate React keys.
 */
export function buildRenderableColorPalette(
  presets: readonly string[],
  extras: readonly (string | null | undefined)[] = [],
): string[] {
  return dedupeHexPalette([...presets, ...extras.filter(Boolean) as string[]]);
}
