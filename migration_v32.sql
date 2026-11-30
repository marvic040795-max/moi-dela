-- v32: ссылки на «План недели» для стороннего наблюдателя (только чтение, по паролю)
create table if not exists plan_shares (
  token text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  salt text not null,
  pass_hash text not null,
  names text not null default 'short',     -- short | hide
  mode text not null default 'both',       -- plan | fact | both
  snapshot jsonb,
  updated_at timestamptz not null default now(),
  revoked boolean not null default false
);
alter table plan_shares enable row level security;
drop policy if exists plan_shares_owner on plan_shares;
create policy plan_shares_owner on plan_shares for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- наблюдатель таблицу напрямую не читает: только функция plan-share (service role) после проверки пароля
