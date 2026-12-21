import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { Icon } from '../components/Icon.tsx'
import list from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { Amount } from '../money/Amount.tsx'
import { Balance } from '../money/Balance.tsx'
import { formatDate } from '../money/format.ts'
import { pageTitle } from './pageTitle.ts'
import styles from './StylePreviewPage.module.css'

// Sample currencies, as GET /currencies lists them.
const CRC = { code: 'CRC', name: 'Costa Rican colón', symbol: '₡' }
const MXN = { code: 'MXN', name: 'Mexican peso', symbol: '$' }
const USD = { code: 'USD', name: 'US dollar', symbol: '$' }

/*
 * TEMPORARY: a preview of the app's look (colors, buttons, fields, tables, badges, dialogs) to
 * check the *Visual style* feature in both themes and at phone width. The accounts list
 * replaces it at "/" (feature *Accounts list*). The data is fixed sample strings as the API
 * sends them, shown through the real formatters: nothing is calculated here.
 */
export function StylePreviewPage() {
  return (
    <>
      <title>{pageTitle('Style preview')}</title>
      <h1 className={styles.title}>
        <Icon name="wallet" size={26} /> mybudget
      </h1>
      <p className={page.hint}>A preview of the app's look, until its pages arrive.</p>

      <section aria-labelledby="accounts-heading">
        <div className={list.titleRow}>
          <h2 id="accounts-heading">
            <Icon name="accounts" /> Accounts
          </h2>
          <Link to="/" className={page.actionLink}>
            <Icon name="plus" /> New account
          </Link>
        </div>
        <div className={list.tableScroll}>
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Type</th>
                <th scope="col">Bank</th>
                <th scope="col">Status</th>
                <th scope="col" className={list.numeric}>
                  Balance
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Savings</td>
                <td>Bank</td>
                <td>Bank A</td>
                <td>
                  <Badge tone="success">Open</Badge>
                </td>
                <td className={list.numeric}>
                  <Balance balance="1250000.00" currency={CRC} accountType="BANK" />
                </td>
              </tr>
              <tr>
                <td>Visa</td>
                <td>Credit card</td>
                <td>Bank B</td>
                <td>
                  <Badge tone="success">Open</Badge>
                </td>
                <td className={list.numeric}>
                  <Balance balance="-320.50" currency={USD} accountType="CREDIT_CARD" withCode />
                </td>
              </tr>
              <tr>
                <td>Wallet</td>
                <td>Cash</td>
                <td>—</td>
                <td>
                  <Badge tone="neutral">Closed</Badge>
                </td>
                <td className={list.numeric}>
                  <Balance balance="1500.00" currency={MXN} accountType="CASH" withCode />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="transactions-heading" className={styles.section}>
        <h2 id="transactions-heading">
          <Icon name="transactions" /> Transactions
        </h2>
        <div className={list.tableScroll}>
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Description</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col" className={list.numeric}>
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{formatDate('2026-12-20')}</td>
                <td>
                  <Icon name="outflow" /> Lunch
                </td>
                <td>Food › Restaurants</td>
                <td>
                  <Badge tone="warning">Pending</Badge>
                </td>
                <td className={list.numeric}>
                  <Amount amount="2500.50" currency={CRC} flow="OUTFLOW" />
                </td>
              </tr>
              <tr>
                <td>{formatDate('2026-12-15')}</td>
                <td>
                  <Icon name="inflow" /> Salary
                </td>
                <td>Income</td>
                <td>
                  <Badge tone="success">Reconciled</Badge>
                </td>
                <td className={list.numeric}>
                  <Amount amount="850000.00" currency={CRC} flow="INFLOW" />
                </td>
              </tr>
              <tr>
                <td>{formatDate('2026-12-31')}</td>
                <td>
                  <Icon name="transfer" /> Card payment
                </td>
                <td>—</td>
                <td>
                  <Badge tone="info">Planned</Badge>
                </td>
                <td className={list.numeric}>
                  <Amount amount="150000.00" currency={CRC} />
                </td>
              </tr>
              <tr>
                <td>{formatDate('2026-01-01')}</td>
                <td>Initial balance</td>
                <td>—</td>
                <td>
                  <Badge tone="neutral">Initial</Badge>
                </td>
                <td className={list.numeric}>
                  <Amount amount="400000.00" currency={CRC} flow="INFLOW" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="details-heading" className={styles.section}>
        <h2 id="details-heading">
          <Icon name="info" /> Details
        </h2>
        <dl className={page.details}>
          <dt>Currency</dt>
          <dd>Costa Rican colón (CRC)</dd>
          <dt>Type</dt>
          <dd>Bank</dd>
          <dt>Updated</dt>
          <dd>Dec 20, 2026, 10:00</dd>
        </dl>
      </section>

      <section aria-labelledby="edit-heading" className={page.card}>
        <h2 id="edit-heading">
          <Icon name="edit" /> Edit the account
        </h2>
        <form className={styles.form} onSubmit={preventSubmit}>
          <label className={page.field}>
            Name
            <input name="name" defaultValue="Savings" maxLength={120} required />
          </label>
          <label className={page.field}>
            Type
            <select name="accountType" defaultValue="BANK">
              <option value="BANK">Bank</option>
              <option value="CREDIT_CARD">Credit card</option>
              <option value="CASH">Cash</option>
            </select>
          </label>
          <label className={page.field}>
            Amount
            <input name="amount" inputMode="decimal" defaultValue="150.25" />
            <span className={page.hint}>Up to 4 decimals.</span>
          </label>
          <label className={page.field}>
            Bank
            <input name="bank" aria-invalid="true" aria-describedby="bank-error" />
            <span id="bank-error" className={styles.fieldError}>
              Must not be blank.
            </span>
          </label>
          <div className={styles.buttons}>
            <button type="submit">
              <Icon name="save" /> Save
            </button>
            <button type="button">Cancel</button>
            <button type="submit" disabled>
              Saving…
            </button>
          </div>
        </form>
        <p className={page.saved}>Saved.</p>
      </section>

      <section aria-labelledby="close-heading" className={`${page.card} ${page.dangerZone}`}>
        <h2 id="close-heading">
          <Icon name="power" /> Close the account
        </h2>
        <p className={page.hint}>Its transactions become read-only until it is reopened.</p>
        <ConfirmButton
          label="Close the account"
          title="Close Savings?"
          message="Its transactions become read-only until it is reopened."
          confirmLabel="Close the account"
          icon="power"
          onConfirm={() => {}}
        />
      </section>
    </>
  )
}

function preventSubmit(event: FormEvent) {
  event.preventDefault()
}
