-- Jalankan seluruh file di Supabase > SQL Editor (aman dijalankan ulang).
create table if not exists public.guestbook (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 60 and char_length(name) <= 60),
  message text not null check (char_length(btrim(message)) between 1 and 500 and char_length(message) <= 500),
  attendance text not null check (attendance in ('Hadir','Tidak Hadir','Masih Ragu')),
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists guestbook_inv_created_idx on public.guestbook (invitation_id, created_at desc);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Tolak ucapan identik dalam 10 menit
create or replace function public.guestbook_no_duplicate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.guestbook g where g.invitation_id = new.invitation_id
      and g.name = new.name and g.message = new.message
      and g.created_at > now() - interval '10 minutes') then
    raise exception 'duplicate_message';
  end if;
  return new;
end $$;
drop trigger if exists guestbook_no_duplicate on public.guestbook;
create trigger guestbook_no_duplicate before insert on public.guestbook
  for each row execute function public.guestbook_no_duplicate();

alter table public.guestbook enable row level security;
-- Hak kolom: pengunjung tidak bisa mengisi is_approved / created_at
revoke all on public.guestbook from anon, authenticated;
grant select on public.guestbook to anon, authenticated;
grant insert (invitation_id, name, message, attendance) on public.guestbook to anon, authenticated;
grant update (is_approved), delete on public.guestbook to authenticated;

drop policy if exists gb_insert on public.guestbook;
create policy gb_insert on public.guestbook for insert to anon, authenticated with check (is_approved = false);
drop policy if exists gb_read_approved on public.guestbook;
create policy gb_read_approved on public.guestbook for select to anon, authenticated using (is_approved);
drop policy if exists gb_admin_read on public.guestbook;
create policy gb_admin_read on public.guestbook for select to authenticated using (public.is_admin());
drop policy if exists gb_admin_update on public.guestbook;
create policy gb_admin_update on public.guestbook for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists gb_admin_delete on public.guestbook;
create policy gb_admin_delete on public.guestbook for delete to authenticated using (public.is_admin());
