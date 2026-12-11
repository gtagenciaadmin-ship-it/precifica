-- O RLS continua validando link, empresa, ativo e validade.
-- O grant para PUBLIC remove divergencias de role entre anon e authenticated.

grant insert on table public.operation_submissions to public;

drop policy if exists operation_submissions_public_insert on public.operation_submissions;
drop policy if exists operation_submissions_authenticated_insert on public.operation_submissions;

drop policy if exists operation_submissions_any_insert on public.operation_submissions;

create policy operation_submissions_any_insert
on public.operation_submissions
for insert to public
with check (
  exists (
    select 1
    from public.operation_links l
    where l.id = link_id
      and l.tenant_id = operation_submissions.tenant_id
      and l.active = true
      and (l.expires_at is null or l.expires_at > now())
  )
);
