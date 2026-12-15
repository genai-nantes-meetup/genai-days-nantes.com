import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { getTicketCtaCopy } from '../../src/lib/pricing';
import AdmissionTicketSection from '../../src/components/AdmissionTicketSection.astro';

describe('AdmissionTicketSection.astro', () => {
  it('renders the 2027 pre-registration call to action', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AdmissionTicketSection);

    expect(html).toContain('id="pass-participant"');
    expect(html).toContain('Rendez-vous en 2027.');
    expect(html).toContain(getTicketCtaCopy('fr').full);
    expect(html).toContain('href="https://tally.so/r/zEKaQM"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener"');
    expect(html).not.toContain('admission-ticket');
    expect(html).not.toContain('147');
    expect(html).toContain('editorial-cta--conversion');
  });

  it('renders the English section on English pages', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AdmissionTicketSection, {
      request: new Request('https://example.com/en/program'),
    });

    expect(html).toContain('See you in 2027.');
    expect(html).toContain('Talks are delivered in French.');
    expect(html).toContain('November 17, 2026');
    expect(html).toContain(getTicketCtaCopy('en').full);
    expect(html).not.toContain(getTicketCtaCopy('fr').full);
  });
});
