import { describe, it, expect } from 'vitest';
import { getSlashlessRedirect } from '../../src/lib/trailing-slash';

describe('getSlashlessRedirect', () => {
  it('drops the trailing slash and keeps the query string', () => {
    expect(getSlashlessRedirect('/fr/')).toBe('/fr');
    expect(getSlashlessRedirect('/en/partners/')).toBe('/en/partners');
    expect(getSlashlessRedirect('/programme///')).toBe('/programme');
    expect(getSlashlessRedirect('/fr/', '?utm_source=x')).toBe('/fr?utm_source=x');
  });

  it('leaves the root and slashless paths alone', () => {
    expect(getSlashlessRedirect('/')).toBeNull();
    expect(getSlashlessRedirect('/fr')).toBeNull();
    expect(getSlashlessRedirect('')).toBeNull();
  });

  it('never redirects to another site', () => {
    expect(getSlashlessRedirect('//evil.com/')).toBeNull();
    expect(getSlashlessRedirect('/\\evil.com/')).toBeNull();
  });
});
