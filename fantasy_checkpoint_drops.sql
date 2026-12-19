-- Season 5 Fantasy drops follow championship checkpoints. No data is re-scored.
-- Run after the base scoring upgrade and the Fantasy history upgrade.
create or replace function public.fantasy_season_dropped_weeks(p_season text)
returns table (player_uuid uuid, round_uuid uuid) language sql stable set search_path=public as $$
  with params as (
    select (select season_drops from public.fantasy_settings where id) as configured,
           coalesce((select scheduled_rounds from public.fantasy_season_metadata where season_id=p_season),15) as finale
  ), progress as (
    select configured, finale,
      count(*) filter(where r.race_index<5) as early,
      count(*) filter(where r.race_index<10) as mid,
      count(*) filter(where r.race_index<finale) as whole
    from params left join public.fantasy_rounds r on r.season_id=p_season and r.status in ('scored','canceled')
    group by configured,finale
  ), checkpoint as (
    select case when p_season<>'5' then configured when whole=finale then configured when mid=10 then least(configured,2) when early=5 then least(configured,1) else 0 end as drop_count,
           case when p_season<>'5' then 2147483647 when whole=finale then finale when mid=10 then 10 when early=5 then 5 else 0 end as eligible
    from progress
  ), ranked as (
    select w.player_id,w.round_id,row_number() over(partition by w.player_id order by w.championship_points,r.race_index) as lowest_order
    from public.fantasy_week_scores w join public.fantasy_rounds r on r.id=w.round_id
    where r.season_id=p_season and r.status='scored' and r.race_index<(select eligible from checkpoint)
  )
  select player_id,round_id from ranked where lowest_order<=(select drop_count from checkpoint);
$$;
revoke all on function public.fantasy_season_dropped_weeks(text) from public, anon, authenticated;

create or replace function public.fantasy_public_standings(season text)
returns jsonb language sql stable security definer set search_path = public as $$
  with scored as (
    select w.player_id, w.round_id, w.raw_score, w.weekly_rank, w.championship_points,
      r.race_index, r.race_name,
      (d.round_uuid is not null) as dropped
    from public.fantasy_week_scores w
    join public.fantasy_rounds r on r.id = w.round_id
    left join public.fantasy_season_dropped_weeks(season) d on d.round_uuid=w.round_id and d.player_uuid=w.player_id
    where r.season_id = season and r.status = 'scored'
  ), totals as (
    select s.player_id,
      sum(s.championship_points) as raw_points,
      sum(s.championship_points) filter (where not s.dropped) as counting_points,
      count(*) as rounds_entered,
      avg(s.raw_score) as average_raw_score,
      max(s.raw_score) as best_weekly_score,
      min(s.championship_points) filter (where not s.dropped) as lowest_counting_score,
      count(*) filter (where s.weekly_rank = 1) as weekly_wins,
      count(*) filter (where s.dropped) as drops_used,
      coalesce(jsonb_agg(jsonb_build_object('round_id', s.round_id, 'race_index', s.race_index, 'race_name', s.race_name, 'points', s.championship_points) order by s.race_index) filter (where s.dropped), '[]'::jsonb) as dropped_rounds
    from scored s
    group by s.player_id
  ), selections as (
    select l.player_id, d.driver_name, count(*) as picks,
      row_number() over (partition by l.player_id order by count(*) desc, d.driver_name) as pick_rank
    from public.fantasy_lineups l
    join public.fantasy_rounds r on r.id = l.round_id
    join public.fantasy_lineup_drivers d on d.lineup_id = l.id
    where r.season_id = season and r.status = 'scored'
    group by l.player_id, d.driver_name
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'player_id', p.id,
    'display_name', p.display_name,
    'counting_points', coalesce(t.counting_points, 0),
    'raw_points', coalesce(t.raw_points, 0),
    'weekly_wins', coalesce(t.weekly_wins, 0),
    'rounds_entered', coalesce(t.rounds_entered, 0),
    'average_raw_score', round(t.average_raw_score, 2),
    'best_weekly_score', t.best_weekly_score,
    'lowest_counting_score', t.lowest_counting_score,
    'drops_used', coalesce(t.drops_used, 0),
    'dropped_rounds', coalesce(t.dropped_rounds, '[]'::jsonb),
    'most_selected_driver', s.driver_name
  ) order by coalesce(t.counting_points, 0) desc, coalesce(t.raw_points, 0) desc, p.display_name), '[]'::jsonb)
  from public.fantasy_players p
  left join totals t on t.player_id = p.id
  left join selections s on s.player_id = p.id and s.pick_rank = 1
  where p.status = 'active'
$$;

create or replace function public.fantasy_my_lineup_history(device_token text, requested_season text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'round_id', r.id,
    'season_id', r.season_id,
    'race_index', r.race_index,
    'race_name', r.race_name,
    'status', r.status,
    'original_submitted_at', l.original_submitted_at,
    'updated_at', l.updated_at,
    'drivers', (select coalesce(jsonb_agg(jsonb_build_object('tier', d.tier, 'driver_name', d.driver_name) order by d.tier), '[]'::jsonb) from public.fantasy_lineup_drivers d where d.lineup_id = l.id),
    'raw_score', w.raw_score,
    'weekly_rank', w.weekly_rank,
    'championship_points', w.championship_points,
    'dropped', (drop_state.round_uuid is not null)
  ) order by r.race_index), '[]'::jsonb)
  from public.fantasy_lineups l
  join public.fantasy_rounds r on r.id = l.round_id
  left join public.fantasy_week_scores w on w.round_id = l.round_id and w.player_id = l.player_id
  left join public.fantasy_season_dropped_weeks(requested_season) drop_state on drop_state.round_uuid=l.round_id and drop_state.player_uuid=l.player_id
  where l.player_id = public.fantasy_device_player(device_token) and r.season_id = requested_season
$$;

do $$
begin
  if exists (select 1 from public.fantasy_rounds where season_id='5' and status='scored') then
    perform public.fantasy_rebuild_season_recap('5');
  end if;
end $$;
