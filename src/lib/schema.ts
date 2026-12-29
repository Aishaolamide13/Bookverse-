// Generated from schema.sql by scripts/gen-schema.mjs. Keep both in sync.
export const SCHEMA_SQL = String.raw`-- BookVerse schema. Postgres 14+. Applied idempotently at startup and by \`npm run db:migrate\`.

create table if not exists schema_meta (
  key text primary key,
  value text not null
);

create table if not exists users (
  id uuid primary key,
  email text not null,
  password_hash text not null,
  name text not null,
  pen_name text,
  slug text not null unique,
  bio text default '',
  roles text[] not null default array['reader'],
  primary_role text not null default 'reader',
  avatar_file_id uuid,
  city text default '',
  website text default '',
  created_at timestamptz not null default now()
);
create unique index if not exists users_email_lower_idx on users (lower(email));

create table if not exists sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions (user_id);

create table if not exists files (
  id uuid primary key,
  owner_id uuid references users(id) on delete set null,
  name text not null,
  mime text not null,
  size integer not null,
  kind text not null default 'other',
  data bytea,
  pathname text,
  storage text not null default 'db',
  created_at timestamptz not null default now()
);
alter table files alter column data drop not null;
alter table files add column if not exists pathname text;
alter table files add column if not exists storage text not null default 'db';

create table if not exists books (
  id uuid primary key,
  author_id uuid not null references users(id) on delete cascade,
  title text not null,
  slug text not null unique,
  subtitle text default '',
  description text not null default '',
  genre text not null default 'Fiction',
  tags text[] not null default '{}',
  language text not null default 'English',
  cover_file_id uuid references files(id) on delete set null,
  manuscript_file_id uuid references files(id) on delete set null,
  manuscript_name text default '',
  samples jsonb not null default '[]'::jsonb,
  price_kobo integer not null default 0,
  is_free boolean not null default false,
  status text not null default 'draft',
  pages integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists books_status_idx on books (status, published_at desc);
create index if not exists books_author_idx on books (author_id);

create table if not exists orders (
  id uuid primary key,
  buyer_id uuid not null references users(id) on delete cascade,
  book_id uuid references books(id) on delete set null,
  reference text not null unique,
  amount_kobo integer not null,
  charge_amount_kobo integer,
  author_share_kobo integer not null default 0,
  platform_fee_kobo integer not null default 0,
  currency text not null default 'NGN',
  status text not null default 'pending',
  provider text not null default 'paystack',
  payment_mode text not null default 'test',
  provider_reference text,
  paid_at timestamptz,
  failure_reason text,
  created_at timestamptz not null default now()
);
alter table orders add column if not exists charge_amount_kobo integer;
create index if not exists orders_buyer_idx on orders (buyer_id, created_at desc);
create index if not exists orders_book_idx on orders (book_id);

create table if not exists reading_list (
  user_id uuid not null references users(id) on delete cascade,
  book_id uuid not null references books(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table if not exists reading_progress (
  user_id uuid not null references users(id) on delete cascade,
  book_id uuid not null references books(id) on delete cascade,
  percent integer not null default 0,
  chapter integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table if not exists reviews (
  id uuid primary key,
  book_id uuid not null references books(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  body text not null default '',
  created_at timestamptz not null default now(),
  unique (book_id, user_id)
);

create table if not exists service_listings (
  id uuid primary key,
  provider_id uuid not null references users(id) on delete cascade,
  title text not null,
  category text not null,
  description text not null,
  price_kobo integer not null,
  delivery_days integer not null default 7,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists proposals (
  id uuid primary key,
  listing_id uuid not null references service_listings(id) on delete cascade,
  client_id uuid not null references users(id) on delete cascade,
  provider_id uuid not null references users(id) on delete cascade,
  message text not null,
  amount_kobo integer not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists service_orders (
  id uuid primary key,
  proposal_id uuid references proposals(id) on delete set null,
  listing_id uuid references service_listings(id) on delete set null,
  client_id uuid not null references users(id) on delete cascade,
  provider_id uuid not null references users(id) on delete cascade,
  title text not null,
  amount_kobo integer not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists message_threads (
  id uuid primary key,
  subject text not null default '',
  user_a uuid not null references users(id) on delete cascade,
  user_b uuid not null references users(id) on delete cascade,
  order_id uuid references service_orders(id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists threads_a_idx on message_threads (user_a, last_message_at desc);
create index if not exists threads_b_idx on message_threads (user_b, last_message_at desc);

create table if not exists messages (
  id uuid primary key,
  thread_id uuid not null references message_threads(id) on delete cascade,
  sender_id uuid not null references users(id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_thread_idx on messages (thread_id, created_at);

create table if not exists ledger_transactions (
  id uuid primary key,
  kind text not null,
  ref text not null,
  description text not null,
  mode text not null default 'test',
  currency text not null default 'NGN',
  created_at timestamptz not null default now(),
  unique (kind, ref)
);

create table if not exists ledger_entries (
  id uuid primary key,
  txn_id uuid not null references ledger_transactions(id) on delete cascade,
  account text not null,
  direction text not null check (direction in ('debit','credit')),
  amount_kobo integer not null check (amount_kobo > 0),
  created_at timestamptz not null default now()
);
create index if not exists ledger_account_idx on ledger_entries (account);
create index if not exists ledger_txn_idx on ledger_entries (txn_id);

create table if not exists notifications (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text default '',
  href text default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications (user_id, created_at desc);

create table if not exists clubs (
  id uuid primary key,
  owner_id uuid references users(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null default '',
  city text default '',
  is_virtual boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists club_members (
  club_id uuid not null references clubs(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

create table if not exists club_posts (
  id uuid primary key,
  club_id uuid not null references clubs(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists club_events (
  id uuid primary key,
  club_id uuid not null references clubs(id) on delete cascade,
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  location text not null default 'Online',
  created_at timestamptz not null default now()
);

create table if not exists club_event_rsvps (
  event_id uuid not null references club_events(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists ai_conversations (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_conv_user_idx on ai_conversations (user_id, updated_at desc);

create table if not exists ai_messages (
  id uuid primary key,
  conversation_id uuid not null references ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_msg_conv_idx on ai_messages (conversation_id, created_at);

create table if not exists designs (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  template text not null default 'blank',
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists designs_user_idx on designs (user_id, updated_at desc);

create table if not exists campaigns (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  book_id uuid references books(id) on delete set null,
  title text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists campaigns_user_idx on campaigns (user_id, updated_at desc);

create table if not exists rate_limits (
  key text primary key,
  count integer not null default 0,
  window_start timestamptz not null default now()
);

insert into schema_meta (key, value) values ('version', '1')
on conflict (key) do update set value = excluded.value;
`;
