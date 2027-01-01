create table if not exists game_state (
  id integer primary key,
  host text,
  started_at timestamptz
);

insert into game_state (id, host, started_at)
values (1, null, null)
on conflict (id) do nothing;
