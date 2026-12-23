-- =============================================================================
-- SWIPE CHESS — Supabase Schema & Jackbox Two-Code Multiplayer RPCs
-- =============================================================================
-- How to run:
--   1. Open your Supabase project -> SQL Editor -> paste & run this file
--      (or let Antigravity run it automatically once Supabase MCP is signed in).
--   2. Copy your Project URL and Publishable Key (anon key) into:
--        - GitHub repo Secrets: VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY
--        - (Optional local dev): chess/.env.local
--
-- Security architecture:
--   - `public.chess_matches` holds ONLY public board state (FEN, last move, turn,
--     status) so Supabase Realtime can push instant moves to players in that room.
--   - `public.chess_match_seats` holds the two private personal seat codes
--     (Ice-Silver `XXXX-W###` and Crimson-Obsidian `XXXX-B###`). RLS is enabled
--     with ZERO direct policies so no client can list or read opponent codes.
--   - All writes go through validated SECURITY DEFINER RPC functions that verify
--     the caller's seat code and enforce turn order + optimistic concurrency lock.
-- =============================================================================

create extension if not exists pgcrypto;

-- 1. Public match state table (broadcast via Realtime, read-only to anon)
create table if not exists public.chess_matches (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  pgn text not null default '',
  last_from text,
  last_to text,
  last_san text,
  turn text not null default 'w' check (turn in ('w', 'b')),
  status text not null default 'active' check (status in ('active', 'checkmate', 'draw', 'resigned')),
  winner text check (winner in ('w', 'b', 'draw') or winner is null),
  move_count integer not null default 0,
  theme text not null default 'theme-museum',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Private personal seat codes (completely locked down via RLS)
create table if not exists public.chess_match_seats (
  match_id uuid not null references public.chess_matches(id) on delete cascade,
  side text not null check (side in ('w', 'b')),
  seat_code text not null unique,
  primary key (match_id, side)
);

create index if not exists idx_chess_matches_updated_at
  on public.chess_matches (updated_at desc);

create index if not exists idx_chess_match_seats_match_id
  on public.chess_match_seats (match_id);

-- 3. Enable Row Level Security on every table
alter table public.chess_matches enable row level security;
alter table public.chess_match_seats enable row level security;

-- Allow Realtime & read-only lookup of public board state by room_code;
-- direct INSERT/UPDATE/DELETE are blocked because no write policies exist.
grant usage on schema public to anon, authenticated;
grant select on table public.chess_matches to anon, authenticated;
revoke all on table public.chess_match_seats from anon, authenticated;

drop policy if exists "chess_matches_select_public" on public.chess_matches;
create policy "chess_matches_select_public"
  on public.chess_matches
  for select
  to anon, authenticated
  using (true);

-- Note: public.chess_match_seats intentionally has NO policies for anon/authenticated,
-- keeping personal seat codes completely private behind our RPC functions.

-- 4. Enable Supabase Realtime on public.chess_matches
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chess_matches'
  ) then
    alter publication supabase_realtime add table public.chess_matches;
  end if;
end $$;

-- 5. RPC: Create a new 2-code match
create or replace function public.create_chess_match(
  p_room_code text,
  p_white_code text,
  p_black_code text,
  p_theme text default 'theme-museum'
)
returns public.chess_matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.chess_matches;
begin
  if p_room_code !~ '^[A-Z0-9]{4}$' then
    raise exception 'Invalid room code format';
  end if;
  if p_white_code !~ '^[A-Z0-9]{4}-W[A-Z0-9]{3}$'
     or p_black_code !~ '^[A-Z0-9]{4}-B[A-Z0-9]{3}$' then
    raise exception 'Invalid seat code format';
  end if;

  insert into public.chess_matches (room_code, theme)
  values (p_room_code, coalesce(nullif(p_theme, ''), 'theme-museum'))
  returning * into v_match;

  insert into public.chess_match_seats (match_id, side, seat_code)
  values
    (v_match.id, 'w', p_white_code),
    (v_match.id, 'b', p_black_code);

  return v_match;
end;
$$;

-- 6. RPC: Join or resume a match on ANY device using your personal seat code
create or replace function public.get_chess_match_by_seat(
  p_seat_code text
)
returns table (
  id uuid,
  room_code text,
  fen text,
  pgn text,
  last_from text,
  last_to text,
  last_san text,
  turn text,
  status text,
  winner text,
  move_count integer,
  theme text,
  updated_at timestamptz,
  your_side text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  select
    m.id,
    m.room_code,
    m.fen,
    m.pgn,
    m.last_from,
    m.last_to,
    m.last_san,
    m.turn,
    m.status,
    m.winner,
    m.move_count,
    m.theme,
    m.updated_at,
    s.side as your_side
  from public.chess_match_seats s
  join public.chess_matches m on m.id = s.match_id
  where s.seat_code = upper(trim(p_seat_code));
end;
$$;

-- 7. RPC: Submit a move (verifies seat code owns the active turn + concurrency check)
create or replace function public.submit_chess_move(
  p_seat_code text,
  p_expected_move_count integer,
  p_fen text,
  p_pgn text,
  p_last_from text,
  p_last_to text,
  p_last_san text,
  p_turn text,
  p_status text,
  p_winner text default null
)
returns public.chess_matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seat public.chess_match_seats;
  v_match public.chess_matches;
begin
  select * into v_seat
  from public.chess_match_seats
  where seat_code = upper(trim(p_seat_code));

  if not found then
    raise exception 'Invalid seat code';
  end if;

  select * into v_match
  from public.chess_matches
  where id = v_seat.match_id
  for update;

  if v_match.status <> 'active' then
    raise exception 'Match is already finished';
  end if;

  if v_match.turn <> v_seat.side then
    raise exception 'It is not your turn';
  end if;

  if v_match.move_count <> p_expected_move_count then
    raise exception 'Board updated on another device — syncing latest move';
  end if;

  update public.chess_matches
  set
    fen = p_fen,
    pgn = p_pgn,
    last_from = p_last_from,
    last_to = p_last_to,
    last_san = p_last_san,
    turn = p_turn,
    status = p_status,
    winner = p_winner,
    move_count = v_match.move_count + 1,
    updated_at = now()
  where id = v_match.id
  returning * into v_match;

  return v_match;
end;
$$;

-- 8. RPC: Resign match using personal seat code
create or replace function public.resign_chess_match(
  p_seat_code text
)
returns public.chess_matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seat public.chess_match_seats;
  v_match public.chess_matches;
begin
  select * into v_seat
  from public.chess_match_seats
  where seat_code = upper(trim(p_seat_code));

  if not found then
    raise exception 'Invalid seat code';
  end if;

  update public.chess_matches
  set
    status = 'resigned',
    winner = case when v_seat.side = 'w' then 'b' else 'w' end,
    updated_at = now()
  where id = v_seat.match_id
    and status = 'active'
  returning * into v_match;

  if not found then
    select * into v_match from public.chess_matches where id = v_seat.match_id;
  end if;

  return v_match;
end;
$$;

-- 9. RPC: Start a fresh rematch in the same room (keeps both personal seat codes!)
create or replace function public.rematch_chess_match(
  p_seat_code text
)
returns public.chess_matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seat public.chess_match_seats;
  v_match public.chess_matches;
begin
  select * into v_seat
  from public.chess_match_seats
  where seat_code = upper(trim(p_seat_code));

  if not found then
    raise exception 'Invalid seat code';
  end if;

  update public.chess_matches
  set
    fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    pgn = '',
    last_from = null,
    last_to = null,
    last_san = null,
    turn = 'w',
    status = 'active',
    winner = null,
    move_count = 0,
    updated_at = now()
  where id = v_seat.match_id
  returning * into v_match;

  return v_match;
end;
$$;

-- Grant explicit RPC execution to anon & authenticated clients
grant execute on function public.create_chess_match(text, text, text, text) to anon, authenticated;
grant execute on function public.get_chess_match_by_seat(text) to anon, authenticated;
grant execute on function public.submit_chess_move(text, integer, text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.resign_chess_match(text) to anon, authenticated;
grant execute on function public.rematch_chess_match(text) to anon, authenticated;
