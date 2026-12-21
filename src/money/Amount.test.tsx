import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Amount } from './Amount.tsx'
import { asShown } from '../test/api.ts'
import { formatAmount, formatFlowAmount } from './format.ts'
import { Balance } from './Balance.tsx'

const CRC = { code: 'CRC', name: 'Costa Rican colón', symbol: '₡' }
const USD = { code: 'USD', name: 'US dollar', symbol: '$' }

// The components use the browser's language: compare with the formatter's own output (format.test.ts checks it).

describe('Amount', () => {
  it("shows a transaction with its flow's sign", () => {
    render(
      <>
        <Amount amount="850000.00" currency={CRC} flow="INFLOW" />
        <Amount amount="2500.50" currency={CRC} flow="OUTFLOW" />
      </>,
    )

    expect(screen.getByText(asShown(formatFlowAmount('850000.00', 'INFLOW', CRC)))).toHaveTextContent(/^\+/)
    expect(screen.getByText(asShown(formatFlowAmount('2500.50', 'OUTFLOW', CRC)))).toHaveTextContent(
      /^\u2212/,
    )
  })
})

describe('Balance', () => {
  it('shows a credit card below zero as the amount owed, without a minus', () => {
    render(<Balance balance="-320.50" currency={USD} accountType="CREDIT_CARD" withCode />)

    expect(screen.getByText(asShown(formatAmount('320.50', USD, { withCode: true })))).not.toHaveTextContent(
      '\u2212',
    )
    expect(screen.getByText('owed')).toBeInTheDocument()
  })

  it('keeps the minus of any other negative balance', () => {
    render(<Balance balance="-15.00" currency={CRC} accountType="BANK" />)

    expect(screen.getByText(asShown(formatAmount('-15.00', CRC)))).toHaveTextContent(/^\u2212/)
    expect(screen.queryByText('owed')).not.toBeInTheDocument()
  })

  it('shows a credit card with money on it as it is', () => {
    render(<Balance balance="40.00" currency={USD} accountType="CREDIT_CARD" />)

    expect(screen.getByText(asShown(formatAmount('40.00', USD)))).toBeInTheDocument()
    expect(screen.queryByText('owed')).not.toBeInTheDocument()
  })
})
