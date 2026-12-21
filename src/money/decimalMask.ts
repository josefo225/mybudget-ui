/*
 * The amount inputs' mask: thousands separators while typing ("1,250,000.50"), with a point for
 * decimals in every browser, as the API writes them. Only text is handled, never a JS number:
 * this is formatting, not calculating. What is sent is the plain string ("1250000.50").
 */

/** Groups a plain decimal's whole part by thousands: "1250000.5" → "1,250,000.5". */
export function groupDecimal(plain: string): string {
  const point = plain.indexOf('.')
  const whole = point === -1 ? plain : plain.slice(0, point)
  const rest = point === -1 ? '' : plain.slice(point)
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + rest
}

/** The value as the API reads it: the thousands separators taken out. */
export function plainDecimal(text: string): string {
  return text.replaceAll(',', '')
}

/** Keeps the digits and the first point, with at most `maxDecimals` decimals. */
function cleanDecimal(text: string, maxDecimals: number): string {
  const kept = text.replace(/[^\d.]/g, '')
  const point = kept.indexOf('.')
  if (point === -1) {
    return kept
  }
  const decimals = kept
    .slice(point + 1)
    .replaceAll('.', '')
    .slice(0, maxDecimals)
  return maxDecimals === 0 ? kept.slice(0, point) : `${kept.slice(0, point)}.${decimals}`
}

/** The value an input shows for what was typed: cleaned and grouped. */
export function maskDecimal(text: string, maxDecimals: number): string {
  return groupDecimal(cleanDecimal(text, maxDecimals))
}

/**
 * Masks an input's value in place, keeping the caret after the same digit it followed (the
 * separators added or removed around it don't move it).
 */
export function maskInput(input: HTMLInputElement, maxDecimals: number): void {
  const { value } = input
  const masked = maskDecimal(value, maxDecimals)
  if (masked === value) {
    return
  }
  const caret = input.selectionStart ?? value.length
  // How many digits and points were before the caret: the caret goes after as many.
  const kept = value.slice(0, caret).replace(/[^\d.]/g, '').length
  let position = 0
  for (let seen = 0; position < masked.length && seen < kept; position++) {
    if (masked[position] !== ',') {
      seen++
    }
  }
  input.value = masked
  if (input.ownerDocument.activeElement === input) {
    input.setSelectionRange(position, position)
  }
}
