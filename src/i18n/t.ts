import { en } from './en.ts'

export type MessageKey = keyof typeof en

/** The message for `key`, with each `{name}` replaced by `args.name` (left as is when missing). */
export function t(key: MessageKey, args: Record<string, string | number> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in args ? String(args[name]) : placeholder,
  )
}
