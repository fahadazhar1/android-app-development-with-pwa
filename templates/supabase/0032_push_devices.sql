-- 0032: Android app devices that accepted push notifications. Service-role only (no policies): nobody can read or write it from the browser.
create table if not exists push_devices (
  token text primary key check (char_length(token) between 50 and 4096),
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table push_devices enable row level security;
revoke all on push_devices from anon, authenticated;
create table if not exists push_log (
  id bigserial primary key,
  sent_at timestamptz not null default now(),
  sent_by text not null,
  title text not null,
  body text not null,
  path text,
  delivered int not null default 0,
  failed int not null default 0
);
alter table push_log enable row level security;
revoke all on push_log from anon, authenticated;
