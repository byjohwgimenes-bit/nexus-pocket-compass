// Keep generated client sources untouched while making their literal bracket
// reads match the platform's dot-key Vite defines during production bundling.
export function normalizePublicCloudEnv(code: string): string {
  return code.replace(
    /import\.meta\.env\[\s*(['"])(VITE_SUPABASE_URL|VITE_SUPABASE_PUBLISHABLE_KEY)\1\s*\]/g,
    (_match, _quote: string, key: string) => `import.meta.env.${key}`,
  );
}

// Only the generated client's public reads and the auth middleware's public
// connection settings receive the versioned fallback.
export function withPublicCloudFallback(code: string, client: boolean): string {
  const source = client ? normalizePublicCloudEnv(code) : code;
  const fields = { URL: "url", PUBLISHABLE_KEY: "publishableKey" } as const;
  let result = source;
  for (const kind of ["URL", "PUBLISHABLE_KEY"] as const) {
    const runtimeRead = `process.env['SUPABASE_${kind}']`;
    const fallback = `publicCloudConfig.${fields[kind]}`;
    if (client) {
      const browserRead = `import.meta.env.VITE_SUPABASE_${kind}`;
      result = result.replace(
        `${browserRead} || ${runtimeRead}`,
        `${browserRead} || (typeof process !== 'undefined' ? ${runtimeRead} : undefined) || ${fallback}`,
      );
    } else {
      result = result.replace(
        `const SUPABASE_${kind} = ${runtimeRead};`,
        `const SUPABASE_${kind} = ${runtimeRead} || ${fallback};`,
      );
    }
  }
  if (result === source) return source;
  return `import publicCloudConfig from './public-config.json';\n${result}`;
}
