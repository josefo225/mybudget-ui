import { useRef, type FormEvent } from 'react'
import { Link } from 'react-router'
import amount from '../components/Amount.module.css'
import { Badge } from '../components/Badge.tsx'
import { Icon } from '../components/Icon.tsx'
import list from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { pageTitle } from './pageTitle.ts'
import styles from './StylePreviewPage.module.css'
import { ThemeToggle } from './ThemeToggle.tsx'

/*
 * TEMPORARY: a preview of the app's look (colors, buttons, fields, tables, badges, dialogs) to
 * check the *Visual style* feature in both themes and at phone width. The accounts list
 * replaces it at "/" (feature *Accounts list*). The data is fixed sample text, not real
 * amounts: nothing is calculated or formatted here.
 */
export function StylePreviewPage() {
  const dialogRef = useRef<HTMLDialogElement>(null)

  return (
    <main>
      <title>{pageTitle('Style preview')}</title>
      <div className={styles.top}>
        <h1>
          <Icon name="wallet" size={26} /> mybudget
        </h1>
        <ThemeToggle />
      </div>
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
                  <span className={amount.amount}>₡1,250,000.00</span>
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
                  <span className={`${amount.amount} ${amount.outflow}`}>−US$320.50</span>
                  <span className={amount.note}>owed</span>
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
                  <span className={amount.amount}>MX$1,500.00</span>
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
                <td>Dec 20, 2026</td>
                <td>
                  <Icon name="outflow" /> Lunch
                </td>
                <td>Food › Restaurants</td>
                <td>
                  <Badge tone="warning">Pending</Badge>
                </td>
                <td className={list.numeric}>
                  <span className={`${amount.amount} ${amount.outflow}`}>−₡2,500.50</span>
                </td>
              </tr>
              <tr>
                <td>Dec 15, 2026</td>
                <td>
                  <Icon name="inflow" /> Salary
                </td>
                <td>Income</td>
                <td>
                  <Badge tone="success">Reconciled</Badge>
                </td>
                <td className={list.numeric}>
                  <span className={`${amount.amount} ${amount.inflow}`}>+₡850,000.00</span>
                </td>
              </tr>
              <tr>
                <td>Dec 31, 2026</td>
                <td>
                  <Icon name="transfer" /> Card payment
                </td>
                <td>—</td>
                <td>
                  <Badge tone="info">Planned</Badge>
                </td>
                <td className={list.numeric}>
                  <span className={amount.amount}>₡150,000.00</span>
                </td>
              </tr>
              <tr>
                <td>Jan 1, 2026</td>
                <td>Initial balance</td>
                <td>—</td>
                <td>
                  <Badge tone="neutral">Initial</Badge>
                </td>
                <td className={list.numeric}>
                  <span className={`${amount.amount} ${amount.inflow}`}>+₡400,000.00</span>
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
        <button type="button" className={page.dangerButton} onClick={() => dialogRef.current?.showModal()}>
          Close the account
        </button>
        <dialog ref={dialogRef} aria-labelledby="dialog-heading">
          <h2 id="dialog-heading">
            <Icon name="alert" /> Close Savings?
          </h2>
          <p>Its transactions become read-only until it is reopened.</p>
          <div className={styles.buttons}>
            <button type="button" onClick={() => dialogRef.current?.close()}>
              Keep it open
            </button>
            <button type="button" className={page.dangerButton} onClick={() => dialogRef.current?.close()}>
              Close the account
            </button>
          </div>
        </dialog>
      </section>
    </main>
  )
}

function preventSubmit(event: FormEvent) {
  event.preventDefault()
}
