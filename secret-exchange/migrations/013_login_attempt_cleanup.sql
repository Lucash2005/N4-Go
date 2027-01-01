delete from login_attempts
where locked_until is not null
  and locked_until <= now();

delete from login_attempts
where username not in (select username from credentials);
