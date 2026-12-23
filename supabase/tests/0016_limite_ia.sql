-- Rodar só em banco de TESTE. Usuários a1 e a2 da empresa A, b1 da empresa B, x sem empresa.
-- Termina com erro se algo estiver errado; desfaz tudo no final.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1','a1@t'), ('00000000-0000-0000-0000-0000000000a2','a2@t'),
  ('00000000-0000-0000-0000-0000000000b1','b1@t'), ('00000000-0000-0000-0000-0000000000ff','x@t');
do $$ begin assert (select count(*) from public.profiles where email like '%@t') = 4, 'cadastro deixou de criar perfil'; end $$;
insert into public.tenants (id, name) values
  ('00000000-0000-0000-0000-00000000000a','A'), ('00000000-0000-0000-0000-00000000000b','B');
insert into public.tenant_members (tenant_id, user_id, role) values
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000a1','gestor_empresa'),
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000a2','gestor_empresa'),
  ('00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-0000000000b1','gestor_empresa');

create function pg_temp.entrar(final text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || final, true) $$;

set local role authenticated;
do $$
begin
  perform pg_temp.entrar('a1');
  for i in 1..10 loop assert public.registrar_uso_ia() = 'ok', 'uso ' || i; end loop;
  assert public.registrar_uso_ia() = 'aguarde', '11º uso deveria aguardar';
  perform pg_temp.entrar('a2'); assert public.registrar_uso_ia() = 'ok', 'limite curto é por usuário';
  perform pg_temp.entrar('b1'); assert public.registrar_uso_ia() = 'ok', 'outra empresa não é afetada';
  perform pg_temp.entrar('ff'); assert public.registrar_uso_ia() = 'sem_empresa', 'sem empresa';
  begin perform 1 from public.ia_uso; assert false, 'usuário leu ia_uso';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

insert into public.ia_uso (tenant_id, user_id, created_at)
select '00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000a1', now() - interval '2 hours' from generate_series(1, 89);
set local role authenticated;
do $$ begin perform pg_temp.entrar('a2'); assert public.registrar_uso_ia() = 'limite_diario', 'limite diário'; end $$;
reset role;
update public.ia_uso set created_at = now() - interval '25 hours';
set local role authenticated;
do $$ begin perform pg_temp.entrar('a1'); assert public.registrar_uso_ia() = 'ok', 'libera depois de um dia'; end $$;
reset role;

do $$ begin
  assert not has_function_privilege('anon', 'public.registrar_uso_ia()', 'execute');
  assert not has_function_privilege('anon', 'public.handle_new_user()', 'execute');
  assert not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute');
end $$;
rollback;
