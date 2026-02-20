-- Enable RLS on deposit_ledger_transactions so frontend can subscribe to own rows only
alter table public.deposit_ledger_transactions enable row level security;

create policy "Users can read own deposit_ledger_transactions"
  on public.deposit_ledger_transactions
  for select
  using (auth.uid()::text = user_id);

-- Realtime: add table to publication so clients can subscribe (optional; skip if publication does not exist)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'alter publication supabase_realtime add table public.deposit_ledger_transactions';
  end if;
exception when others then
  null; -- ignore if table already in publication or publication name differs
end $$;
