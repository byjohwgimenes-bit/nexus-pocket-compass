import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
const periodSchema = z.object({ start: z.iso.date(), end: z.iso.date() }).refine(p => p.start <= p.end && (Date.parse(p.end) - Date.parse(p.start)) <= 93 * 86400000, 'Escolha um período de até 93 dias, com início anterior ao fim.');
export const getIntegrationStatus = createServerFn({ method: 'GET' }).handler(() => ({
  plaidConfigured: Boolean(process.env['PLAID_CLIENT_ID'] && process.env['PLAID_SECRET'] && process.env['PLAID_ACCESS_TOKEN'] && process.env['PLAID_ALLOWED_USER_ID']),
  mcpConfigured: Boolean(process.env['MCP_SERVER_URL'] && process.env['MCP_ALLOWED_HOST'] && process.env['PLAID_ALLOWED_USER_ID']),
}));
export const querySandbox = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => periodSchema.parse(input)).handler(async ({ data, context }) => {
  const { assertSandboxOwner, readSandbox } = await import('./plaid.server');
  assertSandboxOwner(context.userId, process.env['PLAID_ALLOWED_USER_ID']);
  const clientId = process.env['PLAID_CLIENT_ID']; const secret = process.env['PLAID_SECRET']; const accessToken = process.env['PLAID_ACCESS_TOKEN'];
  if (!clientId || !secret || !accessToken) return { ok: false as const, error: 'Plaid Sandbox não conectado: credenciais ausentes.' };
  try { return { ok: true as const, snapshot: await readSandbox({ clientId, secret, accessToken }, data) }; }
  catch (error) { return { ok: false as const, error: error instanceof Error && error.message.startsWith('Plaid Sandbox:') ? error.message : 'Plaid Sandbox: consulta falhou ou retornou dados incompatíveis. Nenhum dado de demonstração foi usado.' }; }
});
export const probeMcp = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { assertSandboxOwner } = await import('./plaid.server');
  assertSandboxOwner(context.userId, process.env['PLAID_ALLOWED_USER_ID']);
  const url = process.env['MCP_SERVER_URL']; const host = process.env['MCP_ALLOWED_HOST'];
  if (!url || !host) return { ok: false as const, error: 'MCP não configurado. Nenhum servidor foi consultado.' };
  const { testMcp } = await import('./mcp.server');
  try { return { ok: true as const, result: await testMcp(url, host, process.env['MCP_BEARER_TOKEN']) }; }
  catch { return { ok: false as const, error: 'MCP: teste não concluído. Verifique domínio autorizado, URL e autenticação. Integração financeira pendente.' }; }
});
