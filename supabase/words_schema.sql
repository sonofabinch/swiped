-- =============================================================================
-- SWIPE WORDS — Supabase Schema & 2–6 Player Seat-Code Multiplayer RPCs
-- =============================================================================
-- How to run:
--   1. Open your Supabase project -> SQL Editor -> New query
--   2. Paste this entire file and click Run (you'll see "Success. No rows returned")
--   3. Uses the exact same VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY
--      secrets you already added for Swipe Chess!
--
-- Security architecture:
--   - `public.words_matches` holds ONLY public board state, scores, move history,
--     and remaining bag count so Supabase Realtime can push moves instantly.
--   - `public.words_match_seats` holds each player's secret personal seat code
--     (`XXXX-P1##`..`XXXX-P6##`) AND their private letter rack (`rack_json`).
--     RLS is enabled with ZERO direct policies so no player can peek at another
--     player's rack or seat code.
--   - `public.words_match_bags` holds the hidden shuffled tile bag. RLS is
--     enabled with ZERO direct policies so no one can inspect upcoming tiles.
--   - All turns, tile draws, swaps, and passes run atomically through validated
--     SECURITY DEFINER RPCs enforcing seat-code ownership + turn order + lock.
-- =============================================================================

create extension if not exists pgcrypto;

-- 1. Public match state (Realtime broadcast, read-only to anon)
create table if not exists public.words_matches (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  board_json jsonb not null default '{}'::jsonb,
  players_json jsonb not null default '[]'::jsonb,
  bag_count integer not null default 0,
  turn_index integer not null default 0,
  consecutive_passes integer not null default 0,
  status text not null default 'active' check (status in ('active', 'finished')),
  winner_index integer,
  move_count integer not null default 0,
  history_json jsonb not null default '[]'::jsonb,
  theme text not null default 'theme-museum',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Private per-player seat codes & private letter racks
create table if not exists public.words_match_seats (
  match_id uuid not null references public.words_matches(id) on delete cascade,
  seat_index integer not null check (seat_index >= 0 and seat_index <= 5),
  seat_code text not null unique,
  rack_json jsonb not null default '[]'::jsonb,
  primary key (match_id, seat_index)
);

-- 3. Private hidden shuffled tile bag
create table if not exists public.words_match_bags (
  match_id uuid primary key references public.words_matches(id) on delete cascade,
  tiles_json jsonb not null default '[]'::jsonb
);

create index if not exists idx_words_matches_updated_at
  on public.words_matches (updated_at desc);

create index if not exists idx_words_match_seats_match_id
  on public.words_match_seats (match_id);

-- 4. Enable Row Level Security on every table
alter table public.words_matches enable row level security;
alter table public.words_match_seats enable row level security;
alter table public.words_match_bags enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.words_matches to anon, authenticated;
revoke all on table public.words_match_seats from anon, authenticated;
revoke all on table public.words_match_bags from anon, authenticated;

drop policy if exists "words_matches_select_public" on public.words_matches;
create policy "words_matches_select_public"
  on public.words_matches
  for select
  to anon, authenticated
  using (true);

-- 5. Enable Supabase Realtime on public.words_matches
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'words_matches'
  ) then
    alter publication supabase_realtime add table public.words_matches;
  end if;
end $$;

-- 6. RPC: Create a 2–6 player Swipe Words match
create or replace function public.create_words_match(
  p_room_code text,
  p_players_json jsonb,
  p_seats_json jsonb,
  p_bag_json jsonb,
  p_theme text default 'theme-museum'
)
returns public.words_matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.words_matches;
  v_seat jsonb;
  v_player_count integer;
begin
  if p_room_code !~ '^[A-Z0-9]{4}$' then
    raise exception 'Invalid room code format';
  end if;

  v_player_count := jsonb_array_length(p_players_json);
  if v_player_count < 2 or v_player_count > 6 then
    raise exception 'Swipe Words supports 2 to 6 players';
  end if;

  insert into public.words_matches (
    room_code,
    players_json,
    bag_count,
    theme
  )
  values (
    p_room_code,
    p_players_json,
    jsonb_array_length(p_bag_json),
    coalesce(nullif(p_theme, ''), 'theme-museum')
  )
  returning * into v_match;

  insert into public.words_match_bags (match_id, tiles_json)
  values (v_match.id, p_bag_json);

  for v_seat in select * from jsonb_array_elements(p_seats_json)
  loop
    insert into public.words_match_seats (match_id, seat_index, seat_code, rack_json)
    values (
      v_match.id,
      (v_seat->>'seat_index')::integer,
      upper(trim(v_seat->>'seat_code')),
      v_seat->'rack_json'
    );
  end loop;

  return v_match;
end;
$$;

-- 7. RPC: Join or resume on ANY device with your personal seat code (returns match + ONLY your rack)
create or replace function public.get_words_match_by_seat(
  p_seat_code text
)
returns table (
  id uuid,
  room_code text,
  board_json jsonb,
  players_json jsonb,
  bag_count integer,
  turn_index integer,
  consecutive_passes integer,
  status text,
  winner_index integer,
  move_count integer,
  history_json jsonb,
  theme text,
  updated_at timestamptz,
  your_seat_index integer,
  your_rack_json jsonb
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
    m.board_json,
    m.players_json,
    m.bag_count,
    m.turn_index,
    m.consecutive_passes,
    m.status,
    m.winner_index,
    m.move_count,
    m.history_json,
    m.theme,
    m.updated_at,
    s.seat_index as your_seat_index,
    s.rack_json as your_rack_json
  from public.words_match_seats s
  join public.words_matches m on m.id = s.match_id
  where s.seat_code = upper(trim(p_seat_code));
end;
$$;

-- 8. RPC: Submit a word, atomically refill caller's private rack from hidden bag, and advance turn
create or replace function public.submit_words_move(
  p_seat_code text,
  p_expected_move_count integer,
  p_board_json jsonb,
  p_remaining_rack_json jsonb,
  p_score_delta integer,
  p_move_record jsonb
)
returns table (
  id uuid,
  room_code text,
  board_json jsonb,
  players_json jsonb,
  bag_count integer,
  turn_index integer,
  consecutive_passes integer,
  status text,
  winner_index integer,
  move_count integer,
  history_json jsonb,
  theme text,
  updated_at timestamptz,
  your_rack_json jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_seat public.words_match_seats;
  v_match public.words_matches;
  v_bag jsonb;
  v_bag_len integer;
  v_need integer;
  v_draw_count integer;
  v_new_rack jsonb;
  v_next_bag jsonb;
  v_players jsonb;
  v_player_count integer;
  v_next_turn integer;
  v_next_status text := 'active';
  v_winner integer := null;
  v_i integer;
  v_best_score integer := -1;
begin
  select * into v_seat
  from public.words_match_seats ws
  where ws.seat_code = upper(trim(p_seat_code));

  if not found then
    raise exception 'Invalid seat code';
  end if;

  select * into v_match
  from public.words_matches wm
  where wm.id = v_seat.match_id
  for update;

  if v_match.status <> 'active' then
    raise exception 'Match is already finished';
  end if;

  if v_match.turn_index <> v_seat.seat_index then
    raise exception 'It is not your turn yet';
  end if;

  if v_match.move_count <> p_expected_move_count then
    raise exception 'Board updated on another device — syncing latest turn';
  end if;

  select tiles_json into v_bag
  from public.words_match_bags
  where match_id = v_match.id
  for update;

  v_bag_len := jsonb_array_length(v_bag);
  v_need := greatest(0, 7 - jsonb_array_length(p_remaining_rack_json));
  v_draw_count := least(v_need, v_bag_len);

  -- Build refilled rack & remaining bag
  v_new_rack := p_remaining_rack_json;
  for v_i in 0..(v_draw_count - 1) loop
    v_new_rack := v_new_rack || jsonb_build_array(v_bag->v_i);
  end loop;

  if v_draw_count >= v_bag_len then
    v_next_bag := '[]'::jsonb;
  else
    select coalesce(jsonb_agg(elem), '[]'::jsonb)
    into v_next_bag
    from (
      select elem
      from jsonb_array_elements(v_bag) with ordinality as t(elem, ord)
      where ord > v_draw_count
      order by ord
    ) sub;
  end if;

  update public.words_match_bags
  set tiles_json = v_next_bag
  where match_id = v_match.id;

  update public.words_match_seats
  set rack_json = v_new_rack
  where match_id = v_match.id and seat_index = v_seat.seat_index;

  -- Update player score inside players_json
  v_player_count := jsonb_array_length(v_match.players_json);
  select jsonb_agg(
    case
      when (ord - 1) = v_seat.seat_index then
        jsonb_set(
          elem,
          '{score}',
          to_jsonb(coalesce((elem->>'score')::integer, 0) + greatest(0, p_score_delta))
        )
      else elem
    end
    order by ord
  )
  into v_players
  from jsonb_array_elements(v_match.players_json) with ordinality as t(elem, ord);

  v_next_turn := (v_match.turn_index + 1) % v_player_count;

  -- End game if bag is empty and player emptied their rack
  if jsonb_array_length(v_next_bag) = 0 and jsonb_array_length(v_new_rack) = 0 then
    v_next_status := 'finished';
    for v_i in 0..(v_player_count - 1) loop
      if coalesce(((v_players->v_i)->>'score')::integer, 0) > v_best_score then
        v_best_score := coalesce(((v_players->v_i)->>'score')::integer, 0);
        v_winner := v_i;
      end if;
    end loop;
  end if;

  update public.words_matches
  set
    board_json = p_board_json,
    players_json = v_players,
    bag_count = jsonb_array_length(v_next_bag),
    turn_index = v_next_turn,
    consecutive_passes = 0,
    status = v_next_status,
    winner_index = v_winner,
    move_count = v_match.move_count + 1,
    history_json = v_match.history_json || jsonb_build_array(p_move_record),
    updated_at = now()
  where public.words_matches.id = v_match.id
  returning * into v_match;

  return query
  select
    v_match.id,
    v_match.room_code,
    v_match.board_json,
    v_match.players_json,
    v_match.bag_count,
    v_match.turn_index,
    v_match.consecutive_passes,
    v_match.status,
    v_match.winner_index,
    v_match.move_count,
    v_match.history_json,
    v_match.theme,
    v_match.updated_at,
    v_new_rack;
end;
$$;

-- 9. RPC: Pass turn (ends game if every player passes twice in a row)
create or replace function public.pass_words_turn(
  p_seat_code text,
  p_expected_move_count integer
)
returns public.words_matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seat public.words_match_seats;
  v_match public.words_matches;
  v_player_count integer;
  v_next_passes integer;
  v_next_status text := 'active';
  v_winner integer := null;
  v_player_name text;
  v_record jsonb;
  v_i integer;
  v_best_score integer := -1;
begin
  select * into v_seat
  from public.words_match_seats
  where seat_code = upper(trim(p_seat_code));

  if not found then
    raise exception 'Invalid seat code';
  end if;

  select * into v_match
  from public.words_matches
  where id = v_seat.match_id
  for update;

  if v_match.status <> 'active' then
    raise exception 'Match is already finished';
  end if;

  if v_match.turn_index <> v_seat.seat_index then
    raise exception 'It is not your turn';
  end if;

  if v_match.move_count <> p_expected_move_count then
    raise exception 'Board updated — syncing latest turn';
  end if;

  v_player_count := jsonb_array_length(v_match.players_json);
  v_player_name := coalesce((v_match.players_json->v_seat.seat_index)->>'name', 'Player');
  v_next_passes := v_match.consecutive_passes + 1;

  if v_next_passes >= v_player_count * 2 then
    v_next_status := 'finished';
    for v_i in 0..(v_player_count - 1) loop
      if coalesce(((v_match.players_json->v_i)->>'score')::integer, 0) > v_best_score then
        v_best_score := coalesce(((v_match.players_json->v_i)->>'score')::integer, 0);
        v_winner := v_i;
      end if;
    end loop;
  end if;

  v_record := jsonb_build_object(
    'moveId', v_match.move_count + 1,
    'playerIndex', v_seat.seat_index,
    'playerName', v_player_name,
    'type', 'pass',
    'words', '[]'::jsonb,
    'score', 0
  );

  update public.words_matches
  set
    turn_index = (v_match.turn_index + 1) % v_player_count,
    consecutive_passes = v_next_passes,
    status = v_next_status,
    winner_index = v_winner,
    move_count = v_match.move_count + 1,
    history_json = v_match.history_json || jsonb_build_array(v_record),
    updated_at = now()
  where id = v_match.id
  returning * into v_match;

  return v_match;
end;
$$;

-- 10. RPC: Swap selected tiles from caller's rack with the hidden bag
create or replace function public.swap_words_tiles(
  p_seat_code text,
  p_expected_move_count integer,
  p_swap_indices integer[]
)
returns table (
  id uuid,
  room_code text,
  board_json jsonb,
  players_json jsonb,
  bag_count integer,
  turn_index integer,
  consecutive_passes integer,
  status text,
  winner_index integer,
  move_count integer,
  history_json jsonb,
  theme text,
  updated_at timestamptz,
  your_rack_json jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_seat public.words_match_seats;
  v_match public.words_matches;
  v_bag jsonb;
  v_bag_len integer;
  v_swap_count integer;
  v_kept_rack jsonb := '[]'::jsonb;
  v_returned jsonb := '[]'::jsonb;
  v_new_rack jsonb;
  v_next_bag jsonb;
  v_player_count integer;
  v_player_name text;
  v_record jsonb;
  v_i integer;
begin
  select * into v_seat
  from public.words_match_seats ws
  where ws.seat_code = upper(trim(p_seat_code));

  if not found then
    raise exception 'Invalid seat code';
  end if;

  select * into v_match
  from public.words_matches wm
  where wm.id = v_seat.match_id
  for update;

  if v_match.status <> 'active' then
    raise exception 'Match is already finished';
  end if;

  if v_match.turn_index <> v_seat.seat_index then
    raise exception 'It is not your turn';
  end if;

  if v_match.move_count <> p_expected_move_count then
    raise exception 'Board updated — syncing latest turn';
  end if;

  select tiles_json into v_bag
  from public.words_match_bags
  where match_id = v_match.id
  for update;

  v_bag_len := jsonb_array_length(v_bag);
  v_swap_count := coalesce(array_length(p_swap_indices, 1), 0);
  if v_swap_count <= 0 then
    raise exception 'Select at least 1 tile to swap';
  end if;
  if v_bag_len < v_swap_count then
    raise exception 'Not enough tiles left in the bag to swap';
  end if;

  for v_i in 0..(jsonb_array_length(v_seat.rack_json) - 1) loop
    if v_i = any(p_swap_indices) then
      v_returned := v_returned || jsonb_build_array(v_seat.rack_json->v_i);
    else
      v_kept_rack := v_kept_rack || jsonb_build_array(v_seat.rack_json->v_i);
    end if;
  end loop;

  -- Draw fresh tiles from front of bag
  v_new_rack := v_kept_rack;
  for v_i in 0..(v_swap_count - 1) loop
    v_new_rack := v_new_rack || jsonb_build_array(v_bag->v_i);
  end loop;

  -- Re-shuffle remaining bag + returned tiles
  select coalesce(jsonb_agg(elem), '[]'::jsonb)
  into v_next_bag
  from (
    select elem
    from (
      select elem
      from jsonb_array_elements(v_bag) with ordinality as t(elem, ord)
      where ord > v_swap_count
      union all
      select elem
      from jsonb_array_elements(v_returned) as r(elem)
    ) combined
    order by random()
  ) shuffled;

  update public.words_match_bags
  set tiles_json = v_next_bag
  where match_id = v_match.id;

  update public.words_match_seats
  set rack_json = v_new_rack
  where match_id = v_match.id and seat_index = v_seat.seat_index;

  v_player_count := jsonb_array_length(v_match.players_json);
  v_player_name := coalesce((v_match.players_json->v_seat.seat_index)->>'name', 'Player');
  v_record := jsonb_build_object(
    'moveId', v_match.move_count + 1,
    'playerIndex', v_seat.seat_index,
    'playerName', v_player_name,
    'type', 'swap',
    'words', '[]'::jsonb,
    'score', 0
  );

  update public.words_matches
  set
    turn_index = (v_match.turn_index + 1) % v_player_count,
    consecutive_passes = 0,
    move_count = v_match.move_count + 1,
    history_json = v_match.history_json || jsonb_build_array(v_record),
    updated_at = now()
  where public.words_matches.id = v_match.id
  returning * into v_match;

  return query
  select
    v_match.id,
    v_match.room_code,
    v_match.board_json,
    v_match.players_json,
    v_match.bag_count,
    v_match.turn_index,
    v_match.consecutive_passes,
    v_match.status,
    v_match.winner_index,
    v_match.move_count,
    v_match.history_json,
    v_match.theme,
    v_match.updated_at,
    v_new_rack;
end;
$$;

grant execute on function public.create_words_match(text, jsonb, jsonb, jsonb, text) to anon, authenticated;
grant execute on function public.get_words_match_by_seat(text) to anon, authenticated;
grant execute on function public.submit_words_move(text, integer, jsonb, jsonb, integer, jsonb) to anon, authenticated;
grant execute on function public.pass_words_turn(text, integer) to anon, authenticated;
grant execute on function public.swap_words_tiles(text, integer, integer[]) to anon, authenticated;
