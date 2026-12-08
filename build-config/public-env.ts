// Keep generated client sources untouched while making their literal bracket
// reads match the platform's dot-key Vite defines during production bundling.
export function normalizePublicCloudEnv(code: string): string {
  return code.replace(
    /import\.meta\.env\[\s*(['"])(VITE_SUPABASE_URL|VITE_SUPABASE_PUBLISHABLE_KEY)\1\s*\]/g,
    (_match, _quote: string, key: string) => `import.meta.env.${key}`,
  );
}