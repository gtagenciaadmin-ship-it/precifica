-- Use somente no projeto Precifica recém-criado, antes de haver dados reais.
-- Remove apenas a estrutura parcial criada pela migration do Precifica.
-- Não remove o projeto nem usuários do Supabase Auth.

drop table if exists public.audit_logs cascade;
drop table if exists public.ai_usage_events cascade;
drop table if exists public.api_keys cascade;
drop table if exists public.ai_integrations cascade;
drop table if exists public.subscriptions cascade;
drop table if exists public.tenant_members cascade;
drop table if exists public.tenants cascade;
drop table if exists public.profiles cascade;

drop function if exists public.is_tenant_member(uuid) cascade;
drop function if exists public.is_super_admin() cascade;
drop function if exists public.handle_new_user() cascade;

drop type if exists public.ai_provider cascade;
drop type if exists public.account_status cascade;
drop type if exists public.app_role cascade;
