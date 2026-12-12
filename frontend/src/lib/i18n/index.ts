export type Locale = 'en' | 'hi';

const MESSAGES: Record<Locale, Record<string, string>> = {
  en: {
    'app.title': 'LedgerGlass',
    'nav.dashboard': 'Dashboard',
    'nav.expenses': 'My Expenses',
    'nav.payables': 'To Pay',
    'nav.receivables': 'To Receive',
    'nav.debts': 'Direct Debts',
    'nav.statements': 'Statements',
    'nav.settings': 'Settings',
  },
  hi: {
    'app.title': 'लेजरग्लास',
    'nav.dashboard': 'डैशबोर्ड',
    'nav.expenses': 'मेरे खर्च',
    'nav.payables': 'भुगतान करना है',
    'nav.receivables': 'प्राप्त करना है',
    'nav.debts': 'सीधे उधार',
    'nav.statements': 'विवरण',
    'nav.settings': 'सेटिंग्स',
  },
};

export function t(key: string, locale: Locale = 'en'): string {
  return MESSAGES[locale]?.[key] ?? MESSAGES.en[key] ?? key;
}
