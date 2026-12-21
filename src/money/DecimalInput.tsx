import type { ChangeEvent, ComponentProps } from 'react'
import { groupDecimal, maskInput } from './decimalMask.ts'

/** A grouped decimal with a point, as the mask writes it ("1,250,000.50"). */
const GROUPED = '[0-9]{1,3}(,[0-9]{3})*([.][0-9]+)?'

type DecimalInputProps = Omit<ComponentProps<'input'>, 'defaultValue' | 'type' | 'pattern'> & {
  /** The most decimals that can be typed: the API's limit (4 in amounts, 6 in rates). */
  maxDecimals: number
  /** The plain value to start with ("1250000.50"), shown grouped. */
  defaultValue?: string
}

/**
 * A text input for an amount or a rate that shows thousands separators while typing. The form
 * reads it grouped: take the separators out with `plainDecimal` before sending.
 */
export function DecimalInput({ maxDecimals, defaultValue, onChange, ...props }: DecimalInputProps) {
  // Masked first, so the input's own change handler and the form's already read the new value.
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    maskInput(event.currentTarget, maxDecimals)
    onChange?.(event)
  }

  return (
    <input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      pattern={GROUPED}
      defaultValue={defaultValue === undefined ? undefined : groupDecimal(defaultValue)}
      onChange={handleChange}
    />
  )
}
