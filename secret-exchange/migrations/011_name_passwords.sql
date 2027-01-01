delete from sessions;
delete from pairing;
delete from messages;
delete from credentials
where password_hash is null;

update game_state
set host = null,
    started_at = null
where id = 1
  and not exists (select 1 from credentials);
