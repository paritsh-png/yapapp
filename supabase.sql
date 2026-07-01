-- yap. — Supabase schema (run in SQL Editor when you're ready for accounts)
-- Phase 2.5: swap lib/store.ts localStorage calls for these tables.
-- Phase 4 tables (challenges, credits, subscriptions) included so you
-- migrate once.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  name text,
  niche text default 'tech',
  platform text default 'reels',
  language_pref text default 'any',
  plan text default 'free',            -- free | plus | lifetime
  free_takes_used int default 0,
  created_at timestamptz default now()
);

create table public.prompts (
  id bigint generated always as identity primary key,
  text text not null,
  niche text not null,
  format text not null,
  lang text not null default 'en',
  spin_count int default 0
);

create table public.takes (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_ist date not null,               -- streak key, computed server-side
  completed boolean not null default false,  -- duration >= 45s
  duration_sec int not null,
  prompt_text text not null,
  niche text,
  format text,
  lang text,
  transcript text,
  wpm int,
  filler_count int,
  filler_breakdown jsonb,
  scores jsonb,                        -- {hook, retention, delivery}
  feedback jsonb,
  created_at timestamptz default now()
);
create index takes_user_day on public.takes (user_id, day_ist);

-- Phase 4: challenges with streak-based money-back (Razorpay)
create table public.challenges (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('7', '30', '90')),
  amount_paid_inr int not null,
  days_completed int default 0,
  skips_used int default 0,
  skips_allowed int not null,
  status text default 'active',        -- active | completed | failed | refunded
  razorpay_order_id text,
  razorpay_payment_id text,
  started_at timestamptz default now(),
  completed_at timestamptz
);

create table public.daily_credits (
  id bigint generated always as identity primary key,
  challenge_id bigint not null references public.challenges(id) on delete cascade,
  day_ist date not null,
  amount_inr numeric not null,
  take_id bigint references public.takes(id),
  unique (challenge_id, day_ist)
);

create table public.subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  razorpay_subscription_id text unique,
  plan text not null,                  -- weekly | monthly | lifetime
  status text default 'created',      -- created | active | halted | cancelled
  current_period_end timestamptz
);

-- Row Level Security: users only see their own rows
alter table public.profiles enable row level security;
alter table public.takes enable row level security;
alter table public.challenges enable row level security;
alter table public.daily_credits enable row level security;
alter table public.subscriptions enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id);
create policy "own takes" on public.takes
  for all using (auth.uid() = user_id);
create policy "own challenges" on public.challenges
  for all using (auth.uid() = user_id);
create policy "own credits" on public.daily_credits
  for select using (
    exists (select 1 from public.challenges c
            where c.id = challenge_id and c.user_id = auth.uid())
  );
create policy "own subscriptions" on public.subscriptions
  for all using (auth.uid() = user_id);

-- prompts are public read
alter table public.prompts enable row level security;
create policy "prompts readable" on public.prompts for select using (true);
