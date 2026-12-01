import type { CurrencyCode } from '../types'

export const currencyOptions: { code: CurrencyCode; german: string; english: string }[] = [
  { code: 'EUR', german: 'Euro (€)', english: 'Euro (€)' },
  { code: 'USD', german: 'US-Dollar ($)', english: 'US dollar ($)' },
  { code: 'GBP', german: 'Pfund Sterling (£)', english: 'Pound sterling (£)' },
  { code: 'CHF', german: 'Schweizer Franken', english: 'Swiss franc' },
  { code: 'CAD', german: 'Kanadischer Dollar (CA$)', english: 'Canadian dollar (CA$)' },
  { code: 'AUD', german: 'Australischer Dollar (A$)', english: 'Australian dollar (A$)' },
  { code: 'JPY', german: 'Japanischer Yen (¥)', english: 'Japanese yen (¥)' },
  { code: 'NZD', german: 'Neuseeland-Dollar (NZ$)', english: 'New Zealand dollar (NZ$)' },
  { code: 'SEK', german: 'Schwedische Krone', english: 'Swedish krona' },
  { code: 'NOK', german: 'Norwegische Krone', english: 'Norwegian krone' },
  { code: 'DKK', german: 'Dänische Krone', english: 'Danish krone' },
  { code: 'PLN', german: 'Polnischer Złoty', english: 'Polish złoty' },
  { code: 'CZK', german: 'Tschechische Krone', english: 'Czech koruna' },
]

export function formatCurrency(value: number, currency: CurrencyCode, language: 'de' | 'en'): string {
  return new Intl.NumberFormat(language === 'en' ? 'en-IE' : 'de-DE', {
    style: 'currency',
    currency,
  }).format(value)
}
