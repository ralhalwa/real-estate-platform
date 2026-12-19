begin;
-- Replies inherit the inquiry's visibility. Private lead_notes remain separate.
alter table public.leads add column demo_reply jsonb;
create policy no_client_demo_reply on public.leads as restrictive
 for insert to authenticated with check (demo_reply is null);
create policy preserve_demo_reply on public.leads as restrictive
 for update to authenticated using (demo_reply is null) with check (demo_reply is null);
commit;
