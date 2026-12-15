import pricingData from '../content/pricing.json';
import type { Locale } from './i18n';

export const PRICING = pricingData;

export function getPricingCopy(locale: Locale = 'fr'): { name: string; policy: string } {
  return locale === 'en' ? pricingData.en : { name: pricingData.name, policy: pricingData.policy };
}

export function formatPriceAmount(locale: Locale = 'fr'): string {
  return locale === 'en' ? `€${pricingData.amount}` : `${pricingData.amount} €`;
}

// The organizer is not subject to VAT: the displayed price is final.
export function formatPriceTaxNote(locale: Locale = 'fr'): string {
  return locale === 'en' ? 'VAT not applicable' : 'TVA non applicable';
}

export function formatShortPricingLine(locale: Locale = 'fr'): string {
  return `${getPricingCopy(locale).name} · ${formatPriceAmount(locale)} · ${formatPriceTaxNote(locale)}`;
}

/* Édition 2026 terminée : les CTA de billetterie mènent au formulaire de
 * pré-inscription de l'édition 2027 (Tally, voir cta-links.ts). */
const TICKET_CTA_COPY = {
  fr: { compact: 'Me pré-inscrire', full: 'Me pré-inscrire à l’édition 2027' },
  en: { compact: 'Pre-register', full: 'Pre-register for the 2027 edition' },
} as const;

/* `compact` pour le header et la barre mobile, `full` pour le hero et la section. */
export function getTicketCtaCopy(locale: Locale = 'fr'): { compact: string; full: string } {
  return TICKET_CTA_COPY[locale];
}
