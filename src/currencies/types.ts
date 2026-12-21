/** A currency, as `GET /currencies` lists it and other responses embed it. */
export type Currency = {
  /** ISO 4217 code, e.g. "CRC". */
  code: string
  /** English name: the fallback when the browser can't name it in the user's language. */
  name: string
  /** E.g. "₡", "$" (several currencies can share one). */
  symbol: string
}
