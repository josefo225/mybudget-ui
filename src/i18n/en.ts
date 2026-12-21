/** English texts shown to the user: key → message, with `{arg}` placeholders filled by `t`. */
export const en = {
  'app.name': 'mybudget',
  'app.loading': 'Loading…',

  'nav.label': 'Main',
  'nav.skip': 'Skip to content',
  'nav.accounts': 'Accounts',
  'nav.transactions': 'Transactions',
  'nav.categories': 'Categories',
  'nav.settings': 'Settings',
  'theme.light': 'Light theme',
  'theme.dark': 'Dark theme',

  'welcome.title': 'Welcome to mybudget',
  'welcome.text':
    'Before you start, choose your base currency. Each amount in another currency gets an exchange rate to it.',
  'welcome.currency': 'Base currency',
  'welcome.choose': 'Choose a currency',
  'welcome.option': '{name} ({code}, {symbol})',
  'welcome.warning': 'It cannot be changed later: choose carefully.',
  'welcome.submit': 'Save and start',
  'welcome.saving': 'Saving…',

  'money.owed': 'owed',

  'accounts.title': 'Accounts',
  'accounts.filters': 'Filter accounts',
  'accounts.filter.name': 'Name',
  'accounts.filter.status': 'Status',
  'accounts.filter.openOnly': 'Open only',
  'accounts.filter.closedOnly': 'Closed only',
  'accounts.filter.any': 'Any status',
  'accounts.filter.includePlanned': 'Include planned transactions',
  'accounts.search': 'Search',
  'accounts.clear': 'Clear filters',
  'accounts.column.name': 'Name',
  'accounts.column.type': 'Type',
  'accounts.column.bank': 'Bank',
  'accounts.column.currency': 'Currency',
  'accounts.column.status': 'Status',
  'accounts.column.balance': 'Balance',
  'accounts.open': 'Open',
  'accounts.closed': 'Closed',
  'accounts.balance.now': 'Balances without planned transactions: the money there is now.',
  'accounts.balance.withPlanned': 'Balances including planned transactions.',
  'accounts.empty.none': 'You have no open accounts.',
  'accounts.empty.filtered': 'No accounts match these filters.',
  'account.type.BANK': 'Bank',
  'account.type.CREDIT_CARD': 'Credit card',
  'account.type.CASH': 'Cash',

  'pagination.label': 'Pages',
  'pagination.status': 'Page {page} of {pages} · {total} in total',
  'pagination.previous': 'Previous',
  'pagination.next': 'Next',

  'placeholder.text': 'This page comes with the next features.',

  'dialog.cancel': 'Cancel',

  'auth.logout': 'Log out',
  'auth.login': 'Log in',
  'auth.loggedOut.title': 'You have been logged out',
  'auth.loggedOut.text': 'Your session ended. Log in again to continue where you were.',
  'auth.noAccess.title': 'No access to mybudget',
  'auth.noAccess.text':
    'The account {email} does not have access to mybudget yet. Ask the administrator to grant it, or log out and use another account.',

  'error.title': 'Something went wrong',
  'error.page': 'The page could not be shown. Try again.',
  'error.loginFailed': 'The login could not be completed. Try again.',
  'error.notFound.title': 'Page not found',
  'error.notFound.text': 'There is no page at this address.',
  'error.tryAgain': 'Try again',
  'error.home': 'Go to the home page',
  'error.id': 'Error id: {id}',

  // API error codes (docs/mybudget-api.md, Error codes), by `code`.
  'api.request.validation': 'Some fields are not valid: check the messages next to them.',
  'api.request.invalidSort': 'The list cannot be sorted by "{property}".',
  'api.request.invalid': 'The server refused the request. This is a bug in the app.',
  'api.auth.unauthenticated': 'Your session has expired. Log in again.',
  'api.auth.forbidden': 'Your account does not have access to mybudget.',
  'api.account.notFound': 'This account does not exist (id {id}).',
  'api.account.unknown': 'The chosen account does not exist (id {accountId}).',
  'api.account.inactive':
    'The account is closed: its transactions cannot be created, changed or deleted until it is reopened.',
  'api.transaction.notFound': 'This transaction does not exist (id {id}).',
  'api.transaction.initialExists': 'This account already has an initial balance.',
  'api.transaction.initialCategory': 'An initial balance cannot have a category.',
  'api.transaction.initialStatusFixed': 'A transaction cannot change to or from "Initial balance".',
  'api.transaction.reconciled':
    'A reconciled transaction cannot be changed or deleted: change its status back to pending first.',
  'api.transaction.partOfTransfer':
    'This transaction is part of a transfer: change or delete the transfer instead.',
  'api.transfer.notFound': 'This transfer does not exist (id {id}).',
  'api.transfer.sameAccount': 'Choose two different accounts.',
  'api.transfer.initialStatus': 'A transfer cannot be an initial balance.',
  'api.transfer.amountsDiffer': 'Both accounts are in {currencyCode}, so both amounts must be the same.',
  'api.transfer.rateMismatch': 'The exchange rate does not match the two amounts.',
  'api.transfer.baseRateRequired':
    'Neither account is in your base currency: type the exchange rate from {currencyCode} to it.',
  'api.transfer.rateOutOfRange':
    'The two amounts are too far apart to calculate an exchange rate. Check them.',
  'api.transaction.exchangeRateRequired':
    'The account is in {currencyCode}, not your base currency: type the exchange rate.',
  'api.currency.unknown': 'The currency {currencyCode} is not available.',
  'api.category.notFound': 'This category does not exist (id {id}).',
  'api.category.unknown': 'The chosen category does not exist (id {categoryId}).',
  'api.category.inactive': 'The chosen category is closed.',
  'api.category.parentUnknown': 'The chosen parent category does not exist (id {parentId}).',
  'api.category.parentInactive': 'The parent category is closed: reopen it first.',
  'api.category.parentCycle': 'A category cannot be moved under itself or one of its subcategories.',
  'api.category.nameTaken':
    'Another category at this level is already called "{name}" (closed ones count too).',
  'api.category.maxDepth': 'Categories can be at most {maxDepth} levels deep.',
  'api.configuration.unknown': 'The setting "{name}" does not exist.',
  'api.configuration.notFound': 'The setting "{id}" is not set yet.',
  'api.configuration.alreadySet': 'The setting "{name}" is already set and cannot be set again here.',
  'api.configuration.invalidValue': 'The setting "{name}" must be a whole number from {min} to {max}.',
  'api.configuration.baseCurrencyMissing': 'Choose your base currency first.',
  'api.conflict.version': 'This was changed elsewhere. The page now shows the latest data: try again.',
  'api.conflict.data':
    'This conflicts with a change made elsewhere. The page now shows the latest data: try again.',
  'api.server.error': 'The server had an unexpected error. Try again later.',
  // Not from the backend: the request did not reach it.
  'api.network.unavailable': 'The server could not be reached. Check the connection and try again.',

  // Field rule codes in `request.validation` errors.
  'field.NotBlank': 'Required.',
  'field.NotNull': 'Required.',
  'field.Size': 'Must be {min} to {max} characters long.',
  'field.Positive': 'Must be greater than 0.',
  'field.Digits': 'At most {integer} digits before the decimal point and {fraction} after it.',
} satisfies Record<string, string>
