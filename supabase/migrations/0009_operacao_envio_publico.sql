-- Corrige o envio público do funcionário de forma idempotente.

grant usage on schema public to anon, authenticated;
grant select on table public.operation_links to anon;
grant insert on table public.operation_submissions to anon;
grant select, update on table public.operation_submissions to authenticated;

drop policy if exists operation_links_public_read on public.operation_links;
create policy operation_links_public_read
on public.operation_links
for select to anon
using (active = true and (expires_at is null or expires_at > now()));

drop policy if exists operation_submissions_public_insert on public.operation_submissions;
create policy operation_submissions_public_insert
on public.operation_submissions
for insert to anon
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
