create table if not exists login_throttle (
  bucket text primary key,
  attempts integer not null default 0,
  window_start timestamptz not null default now()
);
