alter table credentials add column if not exists display_name text;

delete from sessions;
delete from pairing;
delete from messages;
delete from credentials;
