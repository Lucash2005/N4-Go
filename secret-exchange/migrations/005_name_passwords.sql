update credentials
set password_hash = null,
    updated_at = now();

delete from sessions;
