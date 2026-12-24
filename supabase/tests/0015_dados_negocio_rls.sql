-- Teste de isolamento e permissões da migração 0015. Rodar só em banco de teste
-- com as empresas A e B e os usuários a1 (gestor A), a2 (usuário A), b1 (gestor B).
\set ON_ERROR_STOP on
create function pg_temp.negado(cmd text) returns void language plpgsql as $$
begin
  begin execute cmd; exception when insufficient_privilege then raise notice 'ok negado: %', cmd; return; end;
  raise exception 'DEVERIA NEGAR: %', cmd;
end $$;
create function pg_temp.igual(n bigint, esperado bigint, nome text) returns void language plpgsql as $$
begin if n is distinct from esperado then raise exception 'FALHOU %: % <> %', nome, n, esperado; end if; raise notice 'ok %', nome; end $$;
\set A '\'00000000-0000-0000-0000-00000000000a\''
\set B '\'00000000-0000-0000-0000-00000000000b\''
set role authenticated;
-- gestor A
set request.uid = '00000000-0000-0000-0000-0000000000a1';
insert into negocio_produtos(tenant_id,id,data) values (:A,'1','{"nome":"A"}');
insert into negocio_funcionarios(tenant_id,id,data) values (:A,'1','{"salarioBruto":1}');
insert into negocio_custos_fixos(tenant_id,id,data) values (:A,'1','{"valor":1}');
insert into negocio_empresa(tenant_id,data) values (:A,'{}') on conflict (tenant_id) do update set data = excluded.data;
-- gestor B: mesmo id '1' funciona, não vê nem altera A
set request.uid = '00000000-0000-0000-0000-0000000000b1';
insert into negocio_produtos(tenant_id,id,data) values (:B,'1','{"nome":"B"}');
select pg_temp.igual(count(*),1,'B vê só o próprio produto') from negocio_produtos;
select pg_temp.igual(count(*),0,'B não vê folha de A') from negocio_funcionarios;
with x as (update negocio_produtos set data='{}' where tenant_id=:A returning 1) select pg_temp.igual(count(*),0,'B não altera A') from x;
with x as (delete from negocio_produtos where tenant_id=:A returning 1) select pg_temp.igual(count(*),0,'B não apaga A') from x;
select pg_temp.negado($$insert into negocio_produtos(tenant_id,id,data) values ('00000000-0000-0000-0000-00000000000a','9','{}')$$);
select pg_temp.negado($$update negocio_produtos set tenant_id='00000000-0000-0000-0000-00000000000a', id='9'$$);
-- usuário comum de A
set request.uid = '00000000-0000-0000-0000-0000000000a2';
select pg_temp.igual(count(*),0,'usuário não vê folha') from negocio_funcionarios;
select pg_temp.igual(count(*),1,'usuário lê custos fixos') from negocio_custos_fixos;
insert into negocio_produtos(tenant_id,id,data) values (:A,'2','{}');
select pg_temp.negado($$insert into negocio_custos_fixos(tenant_id,id,data) values ('00000000-0000-0000-0000-00000000000a','2','{}')$$);
select pg_temp.negado($$insert into negocio_funcionarios(tenant_id,id,data) values ('00000000-0000-0000-0000-00000000000a','2','{}')$$);
with x as (delete from negocio_custos_fixos returning 1) select pg_temp.igual(count(*),0,'usuário não apaga custo fixo') from x;
-- anônimo
reset role; set role anon; set request.uid='';
select pg_temp.negado('select * from negocio_produtos');
select pg_temp.negado('select * from negocio_funcionarios');
reset role;
\echo TODOS OS TESTES PASSARAM
