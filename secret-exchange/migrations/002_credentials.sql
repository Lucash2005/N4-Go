create table if not exists credentials (
  username text primary key,
  password_hash text,
  updated_at timestamptz not null default now()
);
