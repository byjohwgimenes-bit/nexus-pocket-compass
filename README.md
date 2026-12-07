# Nexus Bank AI

Banco fictício educacional para desafio DIO, em português brasileiro. **Não é um banco, não processa transações e não coleta credenciais bancárias reais. Não publicado.**

## Arquitetura

React 19 e TanStack Start; estilos com tokens semânticos; Lovable Cloud fornece proteção de sessão. A interface possui visão geral, chat, contas, extrato filtrável, cartões ilustrativos e integrações. Dados fictícios estão exclusivamente em `src/lib/finance/demo.ts`. O modo Sandbox nunca recorre a fixtures em caso de falha.

`finance.functions.ts` é a fronteira de consulta. Os adaptadores `plaid.server.ts` e `mcp.server.ts` são carregados apenas no servidor. Plaid exige sessão válida e correspondência exata com `PLAID_ALLOWED_USER_ID`; nenhum usuário pode selecionar um token ou identidade pelo navegador. Nenhuma tabela financeira é criada e nenhum token é salvo no navegador.

O chat usa um despachante determinístico de ferramentas (`logic.ts`), não um modelo generativo. Só responde saldos, despesas e movimentações a partir do resultado consultado. Cada resposta mostra ferramenta, origem, moedas e período. Perguntas sem ferramenta recebem erro explícito. Integração com LLM não implementada.

## Configuração Plaid Sandbox

Em Configurações do projeto → Secrets, adicione:
- `PLAID_CLIENT_ID`: Client ID do seu projeto Plaid.
- `PLAID_SECRET`: secret específico do Sandbox.
- `PLAID_ACCESS_TOKEN`: token de um Item do Sandbox, criado externamente seguindo a documentação oficial; nunca use produção.
- `PLAID_ALLOWED_USER_ID`: UUID da única conta de teste do Nexus autorizada a consultar esse Item.

Crie uma conta de teste no Lovable Cloud e entre em Integrações. Não informe senhas de bancos. A presença de secrets significa **configurado**, não conectado; use “Testar e consultar Sandbox”. Há chamadas POST que são consultas somente leitura, exclusivamente para `https://sandbox.plaid.com/accounts/balance/get` e `/transactions/get`. Paginação: 500 por página, até 2.000; resultados truncados têm aviso de consulta parcial. Timeout de 15 segundos por chamada. Período de consulta limitado a 93 dias. Moedas são preservadas e não convertidas; saldos ausentes permanecem indisponíveis.

Documentação oficial:
- https://plaid.com/docs/api/accounts/
- https://plaid.com/docs/api/products/transactions/
- https://plaid.com/docs/sandbox/

O fluxo de criação/troca de tokens do Sandbox é configuração externa, não uma ferramenta deste aplicativo. Nenhum endpoint de pagamentos, transferência, refresh ou criação de transações é implementado.

## MCP real configurável

Este aplicativo **consome** um servidor MCP remoto; não expõe um servidor próprio. O cliente oficial `@modelcontextprotocol/sdk` usa Streamable HTTP e testa `initialize` e `tools/list`. Configure no servidor:
- `MCP_SERVER_URL`: endereço HTTPS oficial do serviço.
- `MCP_ALLOWED_HOST`: domínio exato autorizado, sem esquema ou caminho.
- `MCP_BEARER_TOKEN`: opcional, apenas se exigido pelo serviço.
- `PLAID_ALLOWED_USER_ID`: também protege o diagnóstico MCP.

IPs, hosts locais, URLs com credenciais/query/portas e redirecionamentos são bloqueados. Não há descoberta de endpoints nem execução arbitrária de ferramentas. Um teste de protocolo bem-sucedido **não** confirma integração financeira; o mapeamento financeiro MCP e a autorização por ferramenta permanecem pendentes. Resultados MCP não alimentam o chat.

### Codex e documentação

Conforme a documentação oficial, Codex pode consumir servidores MCP pela CLI ou pelo arquivo `~/.codex/config.toml`. Exemplo oficial do servidor **de documentação OpenAI**, que não fornece dados bancários:

```sh
codex mcp add openaiDeveloperDocs --url https://developers.openai.com/mcp
codex mcp list
```

```toml
[mcp_servers.openaiDeveloperDocs]
url = "https://developers.openai.com/mcp"
```

Referências: https://developers.openai.com/codex/mcp e https://developers.openai.com/learn/docs-mcp . Para um servidor Pluggy, obtenha URL, transporte e método de autenticação na documentação oficial https://docs.pluggy.ai/ . **Não foi confirmado um endpoint MCP Pluggy nesta entrega**; por isso não há URL inventada, configuração pronta ou alegação de conexão. Um MCP de documentação fornece documentação, não saldos.

## Desenvolvimento e testes

```sh
bun install
bun run dev
bunx vitest run --maxWorkers=2
```

Os testes de integridade financeira ficam ao lado das regras em `src/lib/finance/logic.test.ts`. As consultas externas precisam de testes com credenciais válidas antes de qualquer alegação de conexão. Não adicione secrets a arquivos versionados; os valores públicos do Cloud são gerenciados pela plataforma.

## Limitações e pendências

- Sem credenciais Plaid ou MCP neste projeto: ambos ainda não foram conectados/testados contra serviços reais.
- Chat determinístico, sem inferência generativa, recomendações, previsão ou conversão de moedas.
- Demonstração fixa de 01 a 07/12/2026, explicitamente identificada; cartão fictício.
- Um Item Sandbox vinculado a um usuário de teste autorizado; não é uma arquitetura multiusuário bancária de produção.
- MCP: cliente diagnóstico funcional; mapeamento de ferramentas financeiras pendente.
- Sem armazenamento financeiro, exportação, transações reais, webhook ou Plaid Link.
- Publicação não realizada.
