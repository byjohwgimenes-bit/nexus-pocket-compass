import { describe, expect, it } from 'vitest';
import { transformWithOxc } from 'vite';
import { normalizePublicCloudEnv } from '../../build-config/public-env';

describe('Public Cloud environment build reads', () => {
  it('normalizes the generated URL and public key reads to the platform define keys', () => {
    expect(normalizePublicCloudEnv("import.meta.env['VITE_SUPABASE_URL'] || import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']"))
      .toBe('import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY');
  });

  it('leaves private runtime variables and other environment reads unchanged', () => {
    const source = "process.env['SUPABASE_PUBLISHABLE_KEY']; process.env['PLAID_SECRET']; import.meta.env['VITE_OTHER'];";
    expect(normalizePublicCloudEnv(source)).toBe(source);
  });

  it('reproduces the production define failure and resolves it without runtime credentials', async () => {
    const source = "export const config = [import.meta.env['VITE_SUPABASE_URL'], import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']];";
    const options = { define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://example.invalid'),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('public-test-marker'),
      'import.meta.env': '{}',
    } };
    const before = await transformWithOxc(source, 'fixture.ts', options);
    expect(before.code).not.toContain('public-test-marker');
    const after = await transformWithOxc(normalizePublicCloudEnv(source), 'fixture.ts', options);
    expect(after.code).toContain('https://example.invalid');
    expect(after.code).toContain('public-test-marker');
    expect(after.code).not.toContain('VITE_SUPABASE');
  });
});