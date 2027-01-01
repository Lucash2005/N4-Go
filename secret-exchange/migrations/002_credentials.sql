create table if not exists credentials (
  username text primary key,
  password_hash text,
  updated_at timestamptz not null default now()
);

insert into credentials (username, password_hash)
values
  ('paul', null),
  ('wenchi', null),
  ('joanne', null),
  ('lucas', null)
on conflict (username) do nothing;
