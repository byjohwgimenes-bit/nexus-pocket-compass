import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
export function validateMcpUrl(value: string, host: string) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.hostname !== host || url.username || url.password || url.port || url.hash || url.search || /(^localhost$|\.local$|\.internal$|^\d+\.\d+\.\d+\.\d+$|:)/i.test(host)) throw new Error('MCP: URL HTTPS e domínio autorizado são obrigatórios; endereços locais, IPs e redirecionamentos são bloqueados.');
  return url;
}
// Diagnostics only. No arbitrary tool execution and no automatic financial mapping.
export async function testMcp(url: string, host: string, token?: string) {
  const target = validateMcpUrl(url, host);
  const client = new Client({ name: 'nexus-bank-ai', version: '1.0.0' }, { capabilities: {} });
  const safeFetch: typeof fetch = (input, init) => fetch(input, { ...init, redirect: 'manual', signal: AbortSignal.timeout(12000) }).then(response => {
    if (response.status >= 300 && response.status < 400) throw new Error('MCP: redirecionamento bloqueado.');
    return response;
  });
  const transport = new StreamableHTTPClientTransport(target, { fetch: safeFetch, requestInit: { headers: token ? { Authorization: `Bearer ${token}` } : {} } });
  try {
    await client.connect(transport);
    const result = await client.listTools({}, { timeout: 12000 });
    return { testedAt: new Date().toISOString(), tools: result.tools.map(t => ({ name: t.name, readOnly: t.annotations?.readOnlyHint === true })), financialMapping: false as const };
  } catch { throw new Error('MCP: não foi possível concluir initialize e tools/list. Verifique URL, autenticação e compatibilidade Streamable HTTP. Nenhuma ferramenta financeira foi executada.'); }
  finally { await client.close().catch(() => undefined); }
}
