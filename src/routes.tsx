import type { RouteObject } from 'react-router'
import { accountAction, accountLoader } from './accounts/accountRoute.ts'
import { AccountPage } from './accounts/AccountPage.tsx'
import { accountsLoader } from './accounts/accountsLoader.ts'
import { homeLoader } from './accounts/homeLoader.ts'
import { HomePage } from './accounts/HomePage.tsx'
import { AccountsPage } from './accounts/AccountsPage.tsx'
import { newAccountAction, newAccountLoader } from './accounts/newAccountRoute.ts'
import { NewAccountPage } from './accounts/NewAccountPage.tsx'
import { categoriesLoader } from './categories/categoriesLoader.ts'
import { CategoriesPage } from './categories/CategoriesPage.tsx'
import { categoryAction, categoryLoader } from './categories/categoryRoute.ts'
import { CategoryPage } from './categories/CategoryPage.tsx'
import { newCategoryAction, newCategoryLoader } from './categories/newCategoryRoute.ts'
import { NewCategoryPage } from './categories/NewCategoryPage.tsx'
import { callbackLoader, requireLogin } from './auth/authRoutes.ts'
import { budgetEditAction, budgetEditLoader } from './budgets/budgetEditRoute.ts'
import { BudgetEditPage } from './budgets/BudgetEditPage.tsx'
import { budgetLoader } from './budgets/budgetRoute.ts'
import { BudgetPage } from './budgets/BudgetPage.tsx'
import { budgetsLoader } from './budgets/budgetsLoader.ts'
import { BudgetsPage } from './budgets/BudgetsPage.tsx'
import { newBudgetAction, newBudgetLoader } from './budgets/newBudgetRoute.ts'
import { NewBudgetPage } from './budgets/NewBudgetPage.tsx'
import { BaseCurrencyPage } from './configuration/BaseCurrencyPage.tsx'
import { requireBaseCurrency } from './configuration/requireBaseCurrency.ts'
import { importAction, importLoader } from './imports/importRoute.ts'
import { ImportPage } from './imports/ImportPage.tsx'
import { dueAction, dueLoader } from './recurring/dueRoute.ts'
import { expensesLoader } from './reports/expensesLoader.ts'
import { ExpensesPage } from './reports/ExpensesPage.tsx'
import { DuePage } from './recurring/DuePage.tsx'
import { newRuleAction, newRuleLoader } from './recurring/newRuleRoute.ts'
import { NewRulePage } from './recurring/NewRulePage.tsx'
import { ruleAction, ruleLoader } from './recurring/ruleRoute.ts'
import { RulePage } from './recurring/RulePage.tsx'
import { rulesLoader } from './recurring/rulesLoader.ts'
import { RulesPage } from './recurring/RulesPage.tsx'
import { SettingsPage } from './configuration/SettingsPage.tsx'
import { settingsAction, settingsLoader } from './configuration/settingsRoute.ts'
import { welcomeAction, welcomeLoader } from './configuration/welcomeRoute.ts'
import { AppLayout } from './layout/AppLayout.tsx'
import { ErrorPage } from './layout/ErrorPage.tsx'
import { NotFoundPage } from './layout/NotFoundPage.tsx'
import { t } from './i18n/t.ts'
import { newTransferAction, newTransferLoader } from './transfers/newTransferRoute.ts'
import { NewTransferPage } from './transfers/NewTransferPage.tsx'
import { transferAction, transferLoader } from './transfers/transferRoute.ts'
import { TransferPage } from './transfers/TransferPage.tsx'
import { accountTransactionsLoader } from './transactions/accountTransactionsLoader.ts'
import { bulkStatusAction } from './transactions/bulkStatusRoute.ts'
import { AccountTransactionsPage } from './transactions/AccountTransactionsPage.tsx'
import { newTransactionAction, newTransactionLoader } from './transactions/newTransactionRoute.ts'
import { NewTransactionPage } from './transactions/NewTransactionPage.tsx'
import { transactionAction, transactionLoader } from './transactions/transactionRoute.ts'
import { TransactionPage } from './transactions/TransactionPage.tsx'
import { transactionsLoader } from './transactions/transactionsLoader.ts'
import { TransactionsPage } from './transactions/TransactionsPage.tsx'

const loading = <p>{t('app.loading')}</p>

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    path: '/callback',
    loader: callbackLoader,
    hydrateFallbackElement: loading,
    errorElement: <ErrorPage text={t('error.loginFailed')} />,
  },
  {
    // Every page below needs a logged-in user.
    middleware: [requireLogin],
    element: <AppLayout />,
    hydrateFallbackElement: loading,
    errorElement: <ErrorPage />,
    children: [
      // The last step of signup: choosing the base currency.
      { path: 'welcome', loader: welcomeLoader, action: welcomeAction, element: <BaseCurrencyPage /> },
      {
        // Every page below needs the base currency.
        middleware: [requireBaseCurrency],
        children: [
          // The first screen: the accounts grouped, with their totals.
          { index: true, loader: homeLoader, element: <HomePage /> },
          { path: 'accounts', loader: accountsLoader, element: <AccountsPage /> },
          {
            path: 'accounts/new',
            loader: newAccountLoader,
            action: newAccountAction,
            element: <NewAccountPage />,
          },
          { path: 'accounts/:id', loader: accountLoader, action: accountAction, element: <AccountPage /> },
          {
            path: 'accounts/:id/import',
            loader: importLoader,
            action: importAction,
            element: <ImportPage />,
          },
          {
            path: 'accounts/:id/transactions',
            loader: accountTransactionsLoader,
            // Changes the status of the rows selected.
            action: bulkStatusAction,
            element: <AccountTransactionsPage />,
          },
          {
            // A new transaction in that account: the account can't be changed.
            path: 'accounts/:id/transactions/new',
            loader: newTransactionLoader,
            action: newTransactionAction,
            element: <NewTransactionPage />,
          },
          { path: 'categories', loader: categoriesLoader, element: <CategoriesPage /> },
          {
            path: 'categories/new',
            loader: newCategoryLoader,
            action: newCategoryAction,
            element: <NewCategoryPage />,
          },
          {
            path: 'categories/:id',
            loader: categoryLoader,
            action: categoryAction,
            element: <CategoryPage />,
          },
          { path: 'budgets', loader: budgetsLoader, element: <BudgetsPage /> },
          {
            path: 'budgets/new',
            loader: newBudgetLoader,
            action: newBudgetAction,
            element: <NewBudgetPage />,
          },
          { path: 'budgets/:id', loader: budgetLoader, element: <BudgetPage /> },
          {
            path: 'budgets/:id/edit',
            loader: budgetEditLoader,
            action: budgetEditAction,
            element: <BudgetEditPage />,
          },
          { path: 'recurring', loader: dueLoader, action: dueAction, element: <DuePage /> },
          { path: 'recurring/rules', loader: rulesLoader, element: <RulesPage /> },
          {
            path: 'recurring/rules/new',
            loader: newRuleLoader,
            action: newRuleAction,
            element: <NewRulePage />,
          },
          { path: 'recurring/rules/:id', loader: ruleLoader, action: ruleAction, element: <RulePage /> },
          {
            path: 'transactions',
            loader: transactionsLoader,
            // Changes the status of the rows selected.
            action: bulkStatusAction,
            element: <TransactionsPage />,
          },
          {
            path: 'transactions/new',
            loader: newTransactionLoader,
            action: newTransactionAction,
            element: <NewTransactionPage />,
          },
          {
            path: 'transactions/:id',
            loader: transactionLoader,
            action: transactionAction,
            element: <TransactionPage />,
          },
          {
            path: 'transfers/new',
            loader: newTransferLoader,
            action: newTransferAction,
            element: <NewTransferPage />,
          },
          {
            path: 'transfers/:id',
            loader: transferLoader,
            action: transferAction,
            element: <TransferPage />,
          },
          { path: 'reports/expenses', loader: expensesLoader, element: <ExpensesPage /> },
          { path: 'settings', loader: settingsLoader, action: settingsAction, element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
