create table if not exists messages (
  username text primary key,
  body text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists pairing (
  viewer text primary key,
  author text not null unique,
  check (viewer <> author)
);

create table if not exists sessions (
  token text primary key,
  username text not null,
  created_at timestamptz not null default now()
);

insert into messages (username, body)
values
  ('paul', ''),
  ('wenchi', ''),
  ('joanne', ''),
  ('lucas', '')
on conflict (username) do nothing;
