update credentials
set password_hash = 'scrypt$2e1a8101c4f340ce555af3c4dccb5c32$0dbd05cc74c7ebb262e4ae5988fc83934b00910f81c5d4efa61a8196c26571bb46dc04005489c084fe44c4f4f10f275436fcd33774a13cee7324ad73d3258906',
    updated_at = now()
where username = 'paul' and password_hash is null;

update credentials
set password_hash = 'scrypt$d778f2efdbd2844a48eb0e5afd10e443$f854056d83b391e5f1dc2408cf577904dfbd8f1cbc6603fe30441f0666cc9b54f8cc3da9e326d026920dddd54318ce7c775b661180ab7ed5a2689717aa681fd1',
    updated_at = now()
where username = 'wenchi' and password_hash is null;

update credentials
set password_hash = 'scrypt$3032702337b8d0fb9ab6197db708a9ed$3340a6dacea4ae06d781aa36e27bfdd051f3d743579c9932899ef6868575508a68348ceb716524f007f6c18d321f748656f25a44bca1930fe7a0906386bd8233',
    updated_at = now()
where username = 'joanne' and password_hash is null;

update credentials
set password_hash = 'scrypt$5182c23c76dd4cd1ccce98a2d051d00a$a5da675b3fdc88fee1c75c4f42e0b62e3d15a4c89c8f8509cbf46dabdd3aff2dcad7795c5dceb6fc6ae410e4d257aad6d0d147a3b27ba0aea537c957221d11d7',
    updated_at = now()
where username = 'lucas' and password_hash is null;

delete from sessions;
