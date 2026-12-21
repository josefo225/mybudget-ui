import { describe, expect, it } from 'vitest'
import { groupDecimal, maskDecimal, maskInput, plainDecimal } from './decimalMask.ts'

/** A focused input with `value` and the caret at `caret`, as the browser has it after a keystroke. */
function typedInput(value: string, caret: number): HTMLInputElement {
  const input = document.createElement('input')
  document.body.append(input)
  input.focus()
  input.value = value
  input.setSelectionRange(caret, caret)
  return input
}

describe('decimal mask', () => {
  it('groups the whole part by thousands and keeps the decimals as they are', () => {
    expect(groupDecimal('1250000.5')).toBe('1,250,000.5')
    expect(groupDecimal('999')).toBe('999')
    expect(groupDecimal('1000')).toBe('1,000')
    expect(groupDecimal('123456789012.1234')).toBe('123,456,789,012.1234')
    expect(groupDecimal('0.000001')).toBe('0.000001')
    expect(groupDecimal('12.')).toBe('12.')
    expect(groupDecimal('')).toBe('')
  })

  it('takes the separators out for the API', () => {
    expect(plainDecimal('1,250,000.50')).toBe('1250000.50')
    expect(plainDecimal('320.5')).toBe('320.5')
  })

  it('keeps only digits and the first point, up to the decimals allowed', () => {
    expect(maskDecimal('1250000.50', 4)).toBe('1,250,000.50')
    expect(maskDecimal('1,250,000.50', 4)).toBe('1,250,000.50')
    expect(maskDecimal('$ 1 250abc', 4)).toBe('1,250')
    expect(maskDecimal('1.2.3', 4)).toBe('1.23')
    expect(maskDecimal('1.123456789', 6)).toBe('1.123456')
    expect(maskDecimal('1.23456', 4)).toBe('1.2345')
    expect(maskDecimal('1500.5', 0)).toBe('1,500')
    expect(maskDecimal('.5', 4)).toBe('.5')
  })

  it('keeps the caret after the digit it followed when a separator is added before it', () => {
    // "1250" typed, caret at the end: "1,250", caret still at the end.
    const input = typedInput('1250', 4)
    maskInput(input, 4)
    expect(input.value).toBe('1,250')
    expect(input.selectionStart).toBe(5)
  })

  it('keeps the caret in place when typing in the middle', () => {
    // "1,250" with a 9 typed after the 1: "19,250" becomes "19,250", caret after the 9.
    const input = typedInput('19,250', 2)
    maskInput(input, 4)
    expect(input.value).toBe('19,250')
    // "19,250" → a 7 after the 2: "19,2750" becomes "192,750", caret after the 7.
    input.value = '19,2750'
    input.setSelectionRange(5, 5)
    maskInput(input, 4)
    expect(input.value).toBe('192,750')
    expect(input.selectionStart).toBe(5)
  })

  it('moves the caret back when deleting removes a separator', () => {
    // "1,250" with the 1 deleted: ",250" becomes "250", caret at the start.
    const input = typedInput(',250', 0)
    maskInput(input, 4)
    expect(input.value).toBe('250')
    expect(input.selectionStart).toBe(0)
  })

  it('cleans a pasted amount', () => {
    const input = typedInput('USD 1250000.505', 15)
    maskInput(input, 2)
    expect(input.value).toBe('1,250,000.50')
    expect(input.selectionStart).toBe(12)
  })
})
