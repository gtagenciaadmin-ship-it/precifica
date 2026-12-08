# Precifica SaaS — primeira etapa

Esta etapa prepara a fundação multiusuário sem apagar o `localStorage` atual. O aplicativo continua funcionando enquanto a conexão com o Supabase é configurada.

## O que foi preparado

- `tenants`: uma empresa/conta do Precifica.
- `profiles`: usuários autenticados e seus papéis.
- `tenant_members`: vínculo entre usuários e empresas.
- `subscriptions`: trial, plano e status financeiro.
- `ai_integrations`: provedor e credencial criptografada da IA do cliente.
- `api_keys`: chaves individuais para integrações e MCP.
- `ai_usage_events`: consumo e status de operações de IA.
- `audit_logs`: trilha administrativa e de segurança.
- Row Level Security em todas as tabelas SaaS.

## Ativação no Supabase

1. Criar um projeto Supabase de produção.
2. Executar `supabase/migrations/0001_saas_foundation.sql` no SQL Editor ou via Supabase CLI.
3. Executar `supabase/migrations/0002_bootstrap_tenant.sql` no SQL Editor ou via Supabase CLI; essa função cria a empresa, o vínculo de gestor, o trial de 14 dias e o primeiro audit log.
4. Configurar o provedor de e-mail transacional em Authentication > SMTP.
5. Criar o primeiro usuário pelo Supabase Auth.
6. Promover o usuário para `super_admin` em `public.profiles` usando o SQL Editor.
7. Adicionar no ambiente do app as variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (há um modelo em `.env.example`).
8. Testar RLS com pelo menos dois usuários e duas empresas antes de migrar dados.

## Regras importantes

- A senha nunca é criada, visualizada ou armazenada pelo painel administrativo. O administrador gera um fluxo de redefinição.
- Chaves de IA e API não devem ser retornadas ao frontend. A migration reserva os campos, mas a criptografia e o uso devem ocorrer em uma rota server-only com uma chave de criptografia separada.
- A imagem original da nota pode continuar fora do Precifica. A API deve receber somente o JSON estruturado produzido pela IA do cliente, caso essa seja a opção escolhida.
- A API/MCP deve autenticar por chave individual, resolver o `tenant_id` no servidor e aplicar escopos antes de gravar qualquer dado.
- O `localStorage` só será removido depois de existir uma migração/importação confirmada para cada cliente.

## Próximas etapas de código

1. Confirmar a aplicação da migration `0002_bootstrap_tenant.sql` no banco de produção.
2. Validar em produção cadastro, login, criação de tenant e trial.
3. Expandir `/admin` com último acesso, redefinição de senha, pausa/reativação e edição controlada.
4. Migrar os hooks de dados para consultas por `tenant_id` sem apagar o `localStorage`.
5. Adicionar API `/api/v1` com API keys, escopos, rate limit e auditoria.
6. Adicionar endpoint MCP sobre a mesma camada de autorização.
7. Implementar limites de notas por plano, créditos extras e cobrança recorrente.
