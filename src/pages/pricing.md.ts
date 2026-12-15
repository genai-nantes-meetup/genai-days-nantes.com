import type { APIRoute } from 'astro';
import { formatPriceAmount, formatPriceTaxNote, getPricingCopy } from '../lib/pricing';
import { CTA_LINKS } from '../lib/cta-links';
import PRICING from '../content/pricing.json';

export const GET: APIRoute = async ({ site, url }) => {
  const siteUrl = (site ?? new URL(url.origin)).href;

  const body = `# Pricing · GENAI DAYS

## ${getPricingCopy('en').name}

- 2026 edition price: ${formatPriceAmount('en')} per person (${formatPriceTaxNote('en')}), ${PRICING.capacity} seats, sold out
- 2027 edition: ticketing is not open yet, pricing to be announced
- Pre-registration for the 2027 edition: ${CTA_LINKS.tickets}

For partnership or group pricing, contact the team via ${siteUrl}contact.
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
