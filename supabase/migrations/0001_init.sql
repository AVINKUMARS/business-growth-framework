create table public.otp_codes (
  phone_number text primary key,
  otp_hash text,
  expires_at timestamptz,
  attempts int default 0,
  last_sent_at timestamptz,
  is_verified boolean default false,
  verified_at timestamptz,
  session_token text,
  selected_topic int,
  selected_topic_name text,
  pdf_url text,
  downloaded_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.otp_codes enable row level security;

create policy "deny anon all" on public.otp_codes
  for all using (false);
