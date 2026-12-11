-- Permissões explícitas para as tabelas da Operação.
-- RLS define quais linhas podem ser acessadas; GRANT define quais operações o papel pode tentar executar.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on table public.operation_links to authenticated;
grant select on table public.operation_links to anon;

grant select, update on table public.operation_submissions to authenticated;
grant insert on table public.operation_submissions to anon;

grant all privileges on table public.stock_items to authenticated;
grant all privileges on table public.stock_movements to authenticated;
