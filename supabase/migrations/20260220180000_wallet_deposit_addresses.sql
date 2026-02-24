-- Provider-managed deposit addresses and crypto deposit ledger

-- Wallet provider accounts (one per user per provider)
create table if not exists public.wallet_accounts (
    id uuid primary key default gen_random_uuid(),
    user_id text not null,
    provider text not null,
    provider_account_id text not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique(user_id, provider)
);

create index if not exists idx_wallet_accounts_user_id on public.wallet_accounts(user_id);

-- Deposit addresses per chain/asset (stable per user)
create table if not exists public.deposit_addresses (
    id uuid primary key default gen_random_uuid(),
    user_id text not null,
    provider text not null,
    chain text not null,
    asset text not null,
    address text not null,
    tag text,
    qr_payload text not null,
    provider_address_id text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique(user_id, provider, chain, asset)
);

create index if not exists idx_deposit_addresses_user_chain_asset
  on public.deposit_addresses(user_id, provider, chain, asset);
create index if not exists idx_deposit_addresses_address_chain
  on public.deposit_addresses(address, chain);

-- Crypto deposit ledger (webhook events, idempotent by provider_event_id)
create table if not exists public.deposit_ledger_transactions (
    id uuid primary key default gen_random_uuid(),
    user_id text not null,
    type text not null default 'deposit',
    provider text not null,
    chain text not null,
    asset text not null,
    amount numeric(30,18) not null,
    status text not null default 'pending',
    provider_event_id text not null,
    tx_hash text,
    confirmations integer not null default 0,
    raw_event jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique(provider_event_id)
);

create index if not exists idx_deposit_ledger_user_created
  on public.deposit_ledger_transactions(user_id, created_at desc);
create index if not exists idx_deposit_ledger_status
  on public.deposit_ledger_transactions(status);

-- Optional: dead-letter for unmatched webhook events (no retry storm)
create table if not exists public.webhook_deadletter (
    id uuid primary key default gen_random_uuid(),
    provider text not null,
    raw_body jsonb not null default '{}'::jsonb,
    reason text,
    created_at timestamptz not null default now()
);

create index if not exists idx_webhook_deadletter_provider_created
  on public.webhook_deadletter(provider, created_at desc);

-- Trigger for updated_at
drop trigger if exists update_wallet_accounts_updated_at on public.wallet_accounts;
create trigger update_wallet_accounts_updated_at
  before update on public.wallet_accounts
  for each row execute procedure public.update_updated_at_column();

drop trigger if exists update_deposit_addresses_updated_at on public.deposit_addresses;
create trigger update_deposit_addresses_updated_at
  before update on public.deposit_addresses
  for each row execute procedure public.update_updated_at_column();

drop trigger if exists update_deposit_ledger_updated_at on public.deposit_ledger_transactions;
create trigger update_deposit_ledger_updated_at
  before update on public.deposit_ledger_transactions
  for each row execute procedure public.update_updated_at_column();

alter table public.wallet_accounts disable row level security;
alter table public.deposit_addresses disable row level security;
alter table public.deposit_ledger_transactions disable row level security;
alter table public.webhook_deadletter disable row level security;
