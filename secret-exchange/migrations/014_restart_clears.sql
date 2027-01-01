delete from sessions;
delete from pairing;
delete from messages;
delete from login_attempts;
delete from credentials;
delete from login_throttle;

update game_state
set host = null,
    started_at = null,
    reset_at = null
where id = 1;
