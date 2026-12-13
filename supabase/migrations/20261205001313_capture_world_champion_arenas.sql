-- Only the trusted acquisition processor may append a creature after validating its source event.
create table gensrpg_capture_private.registered_creatures (
 owner_id uuid not null references auth.users on delete cascade,
 session_id text not null, world_id text not null,
 player uuid not null references auth.users on delete cascade,
 event_id text not null check(length(trim(event_id))>0),
 instance_id text not null check(length(trim(instance_id))>0),
 creature jsonb not null,
 registered_at timestamptz not null default clock_timestamp(),
 primary key(owner_id,session_id,world_id,instance_id),
 unique(owner_id,session_id,world_id,event_id),
 check((creature->>'instanceId'=instance_id and length(trim(creature->>'speciesId'))>0
 and jsonb_typeof(creature->'level')='number' and (creature->>'level')::integer>0) is true)
);
alter table gensrpg_capture_private.registered_creatures enable row level security;
revoke all on gensrpg_capture_private.registered_creatures from public,anon,authenticated;

create function gensrpg_capture_private.register_acquisition(p_room uuid,p_player uuid,p_event text,p_creature jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare r public.gensrpg_capture_rooms;
begin
 select rooms.* into strict r from public.gensrpg_capture_rooms rooms
 join public.gensrpg_capture_room_members m on m.room_id=rooms.id
 where rooms.id=p_room and rooms.open and m.user_id=p_player;
 insert into gensrpg_capture_private.registered_creatures(owner_id,session_id,world_id,player,event_id,instance_id,creature)
 values(r.owner_id,r.adventure_session_id,r.world_id,p_player,p_event,p_creature->>'instanceId',p_creature)
 on conflict do nothing;
 if not exists(select from gensrpg_capture_private.registered_creatures c
 where c.owner_id=r.owner_id and c.session_id=r.adventure_session_id and c.world_id=r.world_id
 and c.player=p_player and c.event_id=p_event and c.creature=p_creature)
 then raise exception 'Acquisition contradictoire'; end if;
end; $$;
create function public.gensrpg_capture_register_acquisition(p_room uuid,p_player uuid,p_event text,p_creature jsonb)
returns void language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.register_acquisition(p_room,p_player,p_event,p_creature)
$$;
revoke all on function public.gensrpg_capture_register_acquisition,gensrpg_capture_private.register_acquisition from public,anon,authenticated;
grant execute on function public.gensrpg_capture_register_acquisition,gensrpg_capture_private.register_acquisition to service_role;

create table gensrpg_capture_private.champion_arenas (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users on delete cascade,
 session_id text not null, world_id text not null, area_id text not null, building_id text not null,
 champion_name text, champion_id uuid references auth.users on delete cascade, defense jsonb,
 champion_official_hero_id text check(champion_official_hero_id is null or (length(champion_official_hero_id)<=96 and champion_official_hero_id ~ '^hero[.]official[.][0-9]{2}_[a-z_]+$')),
 acquired_at timestamptz, protected_until timestamptz, revision bigint not null default 0,
 unique(owner_id,session_id,world_id,area_id,building_id),
 check ((champion_id is null and defense is null and acquired_at is null and protected_until is null)
 or (champion_id is not null and defense is not null and jsonb_array_length(defense) between 1 and 6
 and acquired_at is not null and protected_until is not null and protected_until>=acquired_at))
);
create table gensrpg_capture_private.arena_challenges (
 id uuid primary key default gen_random_uuid(),
 arena uuid not null references gensrpg_capture_private.champion_arenas on delete cascade,
 room uuid not null references public.gensrpg_capture_rooms on delete cascade,
 challenger uuid not null references auth.users on delete cascade,
 defender uuid, revision bigint not null, defense jsonb not null, eligible_team jsonb, challenger_team jsonb not null,
 phase text not null check(phase in ('invited','live','ai','won','lost','claimed','expired')),
 cooldown bigint not null check(cooldown between 0 and 150119987579),
 invitation_until timestamptz not null, expires_at timestamptz not null,
 request uuid not null, unique(room,challenger,request)
);
create unique index arena_active on gensrpg_capture_private.arena_challenges(arena)
 where phase in ('invited','live','ai','won');
alter table gensrpg_capture_private.champion_arenas enable row level security;
alter table gensrpg_capture_private.arena_challenges enable row level security;
revoke all on gensrpg_capture_private.champion_arenas,gensrpg_capture_private.arena_challenges from public,anon,authenticated;
grant usage on schema gensrpg_capture_private to service_role;

create function gensrpg_capture_private.arena_member(p_room uuid,p_player uuid) returns boolean
language sql set search_path='' as $$
 select exists(select from public.gensrpg_capture_rooms r join public.gensrpg_capture_room_members m on m.room_id=r.id
 where r.open and r.id=p_room and m.user_id=p_player)
$$;
revoke all on function gensrpg_capture_private.arena_member(uuid,uuid) from public,anon,authenticated;


create table gensrpg_capture_private.arena_presence (
 room_id uuid not null references public.gensrpg_capture_rooms on delete cascade,
 player uuid not null references auth.users on delete cascade,
 last_seen timestamptz not null, primary key(room_id,player)
);
alter table gensrpg_capture_private.arena_presence enable row level security;
revoke all on gensrpg_capture_private.arena_presence from public,anon,authenticated;
create function gensrpg_capture_private.arena_present(p_room uuid,p_player uuid)
returns boolean language sql stable set search_path='' as $$
 select gensrpg_capture_private.arena_member(p_room,p_player) and exists(select from gensrpg_capture_private.arena_presence
 where room_id=p_room and player=p_player and last_seen>statement_timestamp()-interval '35 seconds')
$$;
revoke all on function gensrpg_capture_private.arena_present from public,anon,authenticated;

create table gensrpg_capture_private.arena_service_presence(
 combat_sha text primary key check(combat_sha ~ '^[0-9a-f]{40}$'),
 last_poll timestamptz not null
);
alter table gensrpg_capture_private.arena_service_presence enable row level security;
revoke all on gensrpg_capture_private.arena_service_presence from public,anon,authenticated;

alter table gensrpg_capture_private.arena_challenges add column reward_minutes bigint, add column reward jsonb;
create table gensrpg_capture_private.arena_reigns(
 id uuid primary key default gen_random_uuid(), arena uuid not null references gensrpg_capture_private.champion_arenas on delete cascade,
 champion uuid not null references auth.users on delete cascade, acquired_at timestamptz not null, ended_at timestamptz,
 minutes bigint not null check(minutes between 1 and 150119987579), reward jsonb not null, claimed bigint not null default 0
);
create unique index arena_one_reward_reign on gensrpg_capture_private.arena_reigns(arena) where ended_at is null;
create table gensrpg_capture_private.arena_prizes(
 id uuid primary key default gen_random_uuid(), reign uuid not null references gensrpg_capture_private.arena_reigns on delete cascade,
 through_period bigint not null, periods bigint not null check(periods>0), save_id text not null check(length(save_id) between 1 and 130),
 acknowledged boolean not null default false, unique(reign,through_period)
);
alter table gensrpg_capture_private.arena_reigns enable row level security;
alter table gensrpg_capture_private.arena_prizes enable row level security;
revoke all on gensrpg_capture_private.arena_reigns,gensrpg_capture_private.arena_prizes from public,anon,authenticated;
create function gensrpg_capture_private.arena_open(p_room uuid,p_area text,p_building text,p_request uuid,p_members text[]) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 r public.gensrpg_capture_rooms;
 world jsonb; spec jsonb; guardian jsonb;
 title gensrpg_capture_private.champion_arenas;
 prior gensrpg_capture_private.arena_challenges;
 stamp timestamptz; result uuid; team jsonb;
begin
 select * into strict r from public.gensrpg_capture_rooms where id=p_room and gensrpg_capture_private.arena_member(p_room,auth.uid());
 select d.document_text::jsonb into strict world from public.gensrpg_capture_room_world_documents d
 where d.room_id=r.id and d.world_id=r.world_id and d.world_fingerprint=r.world_fingerprint;
 select b->'overrides'->'championArena' into strict spec
 from jsonb_array_elements(world->'areas') a cross join lateral jsonb_array_elements(a->'objects') b
 where a->>'id'=p_area and b->>'id'=p_building;
 if not exists(select from jsonb_array_elements(world->'portals') p
 where p->>'enabled'='true' and p->>'sourceAreaId'=p_area and p->>'targetAreaId'=spec->>'interiorId'
 and p->'trigger'->>'kind'='object-anchor' and p->'trigger'->>'objectId'=p_building)
 then raise exception 'Entrée indisponible'; end if;
 select actor into strict guardian from jsonb_array_elements(world->'areas') a
 cross join lateral jsonb_array_elements(a->'actors') actor
 where a->>'kind'='interior' and a->>'id'=spec->>'interiorId' and actor->>'id'=spec->>'guardianId';
 insert into gensrpg_capture_private.champion_arenas(owner_id,session_id,world_id,area_id,building_id)
 values(r.owner_id,r.adventure_session_id,r.world_id,p_area,p_building) on conflict do nothing;
 select * into strict title from gensrpg_capture_private.champion_arenas t
 where (t.owner_id,t.session_id,t.world_id,t.area_id,t.building_id)=(r.owner_id,r.adventure_session_id::text,r.world_id,p_area,p_building) for update;
 if p_members is null or cardinality(p_members) not between 1 and 6
 or (select count(distinct id) from unnest(p_members) id)<>cardinality(p_members) then raise exception 'Équipe invalide'; end if;
 select jsonb_agg(c.creature order by u.ord) into team from unnest(p_members) with ordinality u(id,ord)
 join gensrpg_capture_private.registered_creatures c on c.instance_id=u.id
 where c.owner_id=r.owner_id and c.session_id=r.adventure_session_id and c.world_id=r.world_id and c.player=auth.uid();
 if team is null or jsonb_array_length(team)<>cardinality(p_members) then raise exception 'Acquisition non vérifiée'; end if;
 select * into prior from gensrpg_capture_private.arena_challenges where room=p_room and challenger=auth.uid() and request=p_request;
 if found then
  if prior.arena<>title.id or prior.challenger_team<>team then raise exception 'Demande déjà utilisée'; end if;
  return prior.id;
 end if;
 stamp=clock_timestamp();
 if title.protected_until>stamp then raise exception 'Cette arène est protégée'; end if;
 if not exists(select from gensrpg_capture_private.arena_starter_catalog cat
 join gensrpg_capture_private.arena_service_presence w using(combat_sha)
 where cat.room_id=p_room and w.last_poll>clock_timestamp()-interval '30 seconds')
 then raise exception 'Arbitre indisponible pour ce monde'; end if;
 if title.champion_id=auth.uid() then raise exception 'Titre déjà détenu'; end if;
 if not exists(select from public.gensrpg_capture_peer_positions pos where pos.room_id=p_room and pos.user_id=auth.uid()
   and pos.world_id=r.world_id and pos.world_fingerprint=r.world_fingerprint and pos.area_id=spec->>'interiorId')
 then raise exception 'Entre dans le bâtiment de l’arène pour défier le gardien'; end if;
 update gensrpg_capture_private.arena_challenges set phase='expired' where arena=title.id and phase in ('invited','live','ai','won')
 and (expires_at<=stamp or not gensrpg_capture_private.arena_member(room,challenger));
 insert into gensrpg_capture_private.arena_challenges(arena,room,challenger,defender,revision,defense,phase,cooldown,invitation_until,expires_at,request,challenger_team,reward_minutes,reward)
 values(title.id,p_room,auth.uid(),title.champion_id,title.revision,coalesce(title.defense,guardian),
 case when gensrpg_capture_private.arena_present(p_room,title.champion_id) then 'invited' else 'ai' end,
 (spec->>'protectionMinutes')::bigint,stamp+interval '60 seconds',stamp+interval '1 hour',p_request,team,(spec->>'rewardIntervalMinutes')::bigint,guardian->'npc'->'trainerReward') returning id into result;
 return result;
end; $$;
create function public.gensrpg_capture_arena_open(p_room uuid,p_area text,p_building text,p_request uuid,p_members text[]) returns uuid
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_open(p_room,p_area,p_building,p_request,p_members) $$;
revoke all on function gensrpg_capture_private.arena_open,public.gensrpg_capture_arena_open from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_open,public.gensrpg_capture_arena_open to authenticated;

create function gensrpg_capture_private.arena_reply(p_challenge uuid,p_accept boolean) returns text
language plpgsql security definer set search_path='' as $$
declare c gensrpg_capture_private.arena_challenges; mode text;
begin
 select * into strict c from gensrpg_capture_private.arena_challenges where id=p_challenge for update;
 if not gensrpg_capture_private.arena_member(c.room,auth.uid()) then raise exception 'Salon inaccessible'; end if;
 if auth.uid() is distinct from c.defender and auth.uid()<>c.challenger then raise exception 'Invitation privée'; end if;
 if c.expires_at<=clock_timestamp() then return 'expired'; end if;
 if c.phase<>'invited' then return c.phase; end if;
 if c.invitation_until<=clock_timestamp() or not gensrpg_capture_private.arena_present(c.room,c.defender) then mode='ai';
 elsif auth.uid()=c.defender and p_accept is not null then mode=case when p_accept then 'live' else 'ai' end;
 else return 'invited'; end if;
 update gensrpg_capture_private.arena_challenges set phase=mode where id=c.id;
 return mode;
end; $$;
create function public.gensrpg_capture_arena_reply(p_challenge uuid,p_accept boolean) returns text
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_reply(p_challenge,p_accept) $$;
revoke all on function gensrpg_capture_private.arena_reply,public.gensrpg_capture_arena_reply from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_reply,public.gensrpg_capture_arena_reply to authenticated;

create function gensrpg_capture_private.arena_verified_result(p_challenge uuid,p_won boolean,p_team jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare c gensrpg_capture_private.arena_challenges;
begin
 select * into strict c from gensrpg_capture_private.arena_challenges where id=p_challenge for update;
 if p_won and p_team is distinct from c.challenger_team then raise exception 'Équipe différente du registre'; end if;
 if p_won is null then raise exception 'Verdict requis'; end if;
 if (c.phase in ('won','claimed') and p_won and c.eligible_team=p_team) or (c.phase='lost' and not p_won) then return; end if;
 if c.phase not in ('live','ai') or c.expires_at<=clock_timestamp() or not gensrpg_capture_private.arena_member(c.room,c.challenger)
 then raise exception 'Combat indisponible'; end if;
 if p_won and (p_team is null or jsonb_array_length(p_team)<1 or
 (select count(distinct nullif(x->>'instanceId','')) from jsonb_array_elements(p_team) x)<>jsonb_array_length(p_team))
 then raise exception 'Équipe invalide'; end if;
 update gensrpg_capture_private.arena_challenges set phase=case when p_won then 'won' else 'lost' end,
 eligible_team=case when p_won then p_team end where id=c.id;
end; $$;
create function public.gensrpg_capture_arena_verified_result(p_challenge uuid,p_won boolean,p_team jsonb) returns void
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_verified_result(p_challenge,p_won,p_team) $$;
revoke all on function gensrpg_capture_private.arena_verified_result,public.gensrpg_capture_arena_verified_result from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_verified_result,public.gensrpg_capture_arena_verified_result to service_role;

create function gensrpg_capture_private.arena_claim(p_challenge uuid,p_members text[],p_hero_name text default null,p_official_hero_id text default null) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare c gensrpg_capture_private.arena_challenges;
 title gensrpg_capture_private.champion_arenas;
 selected jsonb; stamp timestamptz; deadline timestamptz;
begin
 select * into strict title from gensrpg_capture_private.champion_arenas where id=
 (select arena from gensrpg_capture_private.arena_challenges where id=p_challenge and challenger=auth.uid()) for update;
 select * into strict c from gensrpg_capture_private.arena_challenges where id=p_challenge for update;
 if not gensrpg_capture_private.arena_member(c.room,auth.uid()) then raise exception 'Salon inaccessible'; end if;
 if c.phase not in ('won','claimed') then raise exception 'Victoire vérifiée requise'; end if;
 if p_hero_name is not null and (length(btrim(p_hero_name)) not between 1 and 80 or p_hero_name ~ '[[:cntrl:]]') then raise exception 'Nom de héros invalide'; end if;
 if p_official_hero_id is not null and (length(p_official_hero_id)>96 or p_official_hero_id !~ '^hero[.]official[.][0-9]{2}_[a-z_]+$') then raise exception 'Modèle officiel invalide'; end if;
 if p_members is null or cardinality(p_members) not between 1 and 6
 or (select count(distinct id) from unnest(p_members) id)<>cardinality(p_members) then raise exception 'Défense invalide'; end if;
 select jsonb_agg(x order by ord) into selected from unnest(p_members) with ordinality u(id,ord)
 join jsonb_array_elements(c.eligible_team) x on x->>'instanceId'=u.id;
 if selected is null or jsonb_array_length(selected)<>cardinality(p_members) then raise exception 'Créature indisponible'; end if;
 if c.phase='claimed' and title.revision=c.revision+1 and title.defense=selected and title.champion_id=c.challenger then
  if (p_hero_name is not null and title.champion_name is distinct from btrim(p_hero_name)) or (p_official_hero_id is not null and title.champion_official_hero_id is distinct from p_official_hero_id) then raise exception 'Identité du champion déjà enregistrée'; end if;
  return title.protected_until;
 end if;
 stamp=clock_timestamp();
 if c.phase<>'won' or c.expires_at<=stamp or title.revision<>c.revision then raise exception 'Victoire vérifiée requise'; end if;
 deadline=stamp+c.cooldown*interval '1 minute';
 update gensrpg_capture_private.champion_arenas set champion_name=coalesce(btrim(p_hero_name),(select display_name from public.gensrpg_capture_room_members where room_id=c.room and user_id=c.challenger)),champion_official_hero_id=p_official_hero_id,champion_id=c.challenger,defense=selected,acquired_at=stamp,protected_until=deadline,revision=revision+1 where id=title.id;
 update gensrpg_capture_private.arena_reigns set ended_at=stamp where arena=title.id and ended_at is null;
 if c.reward_minutes>0 and c.reward is not null then
  insert into gensrpg_capture_private.arena_reigns(arena,champion,acquired_at,minutes,reward)
  values(title.id,auth.uid(),stamp,c.reward_minutes,c.reward);
 end if;
 update gensrpg_capture_private.arena_challenges set phase='claimed' where id=c.id;
 return deadline;
end; $$;
create function public.gensrpg_capture_arena_claim(p_challenge uuid,p_members text[],p_hero_name text default null,p_official_hero_id text default null) returns timestamptz
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_claim(p_challenge,p_members,p_hero_name,p_official_hero_id) $$;
revoke all on function gensrpg_capture_private.arena_claim(uuid,text[],text,text),public.gensrpg_capture_arena_claim(uuid,text[],text,text) from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_claim(uuid,text[],text,text),public.gensrpg_capture_arena_claim(uuid,text[],text,text) to authenticated;

-- Room participants can recover their pending invitations and victories after reconnecting.
create function gensrpg_capture_private.arena_inbox(p_room uuid) returns jsonb
language sql security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
 'challengeId',c.id,'areaId',a.area_id,'buildingId',a.building_id,
 'challenger',c.challenger,'defender',c.defender,'phase',c.phase,
 'invitationUntil',c.invitation_until,'expiresAt',c.expires_at,
 'eligibleTeam',case when c.challenger=auth.uid() then c.eligible_team end
 ) order by c.expires_at),'[]'::jsonb)
 from gensrpg_capture_private.arena_challenges c
 join gensrpg_capture_private.champion_arenas a on a.id=c.arena
 where c.room=p_room and gensrpg_capture_private.arena_member(p_room,auth.uid())
 and auth.uid() in (c.challenger,c.defender) and c.expires_at>statement_timestamp()
 and c.phase in ('invited','ai','live','won')
$$;
create function public.gensrpg_capture_arena_inbox(p_room uuid) returns jsonb
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_inbox(p_room) $$;
revoke all on function gensrpg_capture_private.arena_inbox,public.gensrpg_capture_arena_inbox from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_inbox,public.gensrpg_capture_arena_inbox to authenticated;

-- The picker intersects these identifiers with the local party. Admission checks ownership again.
create function gensrpg_capture_private.arena_eligible_ids(p_room uuid)
returns text[] language sql stable security definer set search_path='' as $$
 select array(
  select c.instance_id from gensrpg_capture_private.registered_creatures c
  join public.gensrpg_capture_rooms r on r.owner_id=c.owner_id
   and r.adventure_session_id=c.session_id and r.world_id=c.world_id
  where r.id=p_room and c.player=auth.uid()
   and gensrpg_capture_private.arena_member(p_room,auth.uid())
  order by c.instance_id
 )
$$;
create function public.gensrpg_capture_arena_eligible_ids(p_room uuid)
returns text[] language sql stable security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_eligible_ids(p_room)
$$;
revoke all on function gensrpg_capture_private.arena_eligible_ids,public.gensrpg_capture_arena_eligible_ids from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_eligible_ids,public.gensrpg_capture_arena_eligible_ids to authenticated;

-- Provisioned by the trusted Bestiary publisher. Each entry represents a
-- published species with a playable skill. Bind to the exact room setup.
create table gensrpg_capture_private.arena_starter_catalog (
 room_id uuid references public.gensrpg_capture_room_setups(room_id) on delete cascade,
 species_id text not null check(length(trim(species_id))>0),
 rarity text not null check(length(trim(rarity))>0),
 combat_sha text not null check(combat_sha ~ '^[0-9a-f]{40}$'),
 primary key(room_id,species_id)
);
alter table gensrpg_capture_private.arena_starter_catalog enable row level security;
revoke all on gensrpg_capture_private.arena_starter_catalog from public,anon,authenticated;

create function gensrpg_capture_private.issue_starters(p_room uuid,p_species text[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r public.gensrpg_capture_rooms;
 setup public.gensrpg_capture_room_setups;
 starter_level integer;
 species text;
 slot integer=0;
 event_prefix text='starter:'||auth.uid()::text||':';
 creature jsonb;
 team jsonb='[]';
 previous_count integer;
begin
 select * into strict r from public.gensrpg_capture_rooms where id=p_room and world_id is not null
 and gensrpg_capture_private.arena_member(p_room,auth.uid()) for share;
 if not exists(select from gensrpg_capture_private.arena_starter_catalog where room_id=p_room) then return null; end if;
 select * into strict setup from public.gensrpg_capture_room_setups where room_id=p_room and host_session_id=r.adventure_session_id;
 starter_level=coalesce((setup.rules#>>'{starterSelection,startLevel}')::integer,1);
 if cardinality(p_species) is distinct from setup.starter_count::integer or array_ndims(p_species)<>1
 or starter_level not between 1 and least(9999,(setup.rules#>>'{progression,maxLevel}')::integer)
 then raise exception 'Équipe de départ invalide'; end if;
 perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array(r.owner_id,r.adventure_session_id,r.world_id,auth.uid())::text,0));
 select count(*) into previous_count from gensrpg_capture_private.registered_creatures c
 where c.owner_id=r.owner_id and c.session_id=r.adventure_session_id and c.world_id=r.world_id
 and c.player=auth.uid() and starts_with(c.event_id,event_prefix);
 if previous_count>0 and previous_count<>setup.starter_count then raise exception 'Équipe déjà attribuée'; end if;
 foreach species in array p_species loop
  slot=slot+1;
  if not exists(select from gensrpg_capture_private.arena_starter_catalog where room_id=p_room and species_id=species
   and (rarity='rare' or setup.rules#>'{starterSelection,allowAllRarities}'='true'::jsonb))
  then raise exception 'Espèce de départ indisponible'; end if;
  if previous_count=0 then
   creature=jsonb_build_object('instanceId',gen_random_uuid(),'speciesId',species,'level',starter_level);
   perform gensrpg_capture_private.register_acquisition(p_room,auth.uid(),event_prefix||slot,creature);
  else
   select c.creature into strict creature from gensrpg_capture_private.registered_creatures c
   where c.owner_id=r.owner_id and c.session_id=r.adventure_session_id and c.world_id=r.world_id
   and c.player=auth.uid() and c.event_id=event_prefix||slot;
   if creature->>'speciesId'<>species or (creature->>'level')::integer<>starter_level
   then raise exception 'Équipe déjà attribuée'; end if;
  end if;
  team=team||jsonb_build_array(creature);
 end loop;
 return team;
end; $$;
create function public.gensrpg_capture_issue_starters(p_room uuid,p_species text[])
returns jsonb language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.issue_starters(p_room,p_species)
$$;
revoke all on function public.gensrpg_capture_issue_starters,gensrpg_capture_private.issue_starters from public,anon,authenticated;
grant execute on function public.gensrpg_capture_issue_starters,gensrpg_capture_private.issue_starters to authenticated;

create function gensrpg_capture_private.publish_starter_catalog(p_room uuid,p_catalog jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare existing jsonb; incoming jsonb;
begin
 perform 1 from public.gensrpg_capture_rooms where id=p_room and open for update;
 if not found then raise exception 'Salon fermé'; end if;
 select jsonb_agg(jsonb_build_array(x.species_id,x.rarity,p_catalog->>'combat_sha') order by x.species_id)
 into incoming from jsonb_to_recordset(p_catalog->'species') as x(species_id text,rarity text);
 if incoming is null then raise exception 'Catalogue vide'; end if;
 select jsonb_agg(jsonb_build_array(species_id,rarity,combat_sha) order by species_id)
 into existing from gensrpg_capture_private.arena_starter_catalog where room_id=p_room;
 if existing=incoming then return; end if;
 if existing is not null then raise exception 'Catalogue déjà publié'; end if;
 insert into gensrpg_capture_private.arena_starter_catalog(room_id,species_id,rarity,combat_sha)
 select p_room,x.species_id,x.rarity,p_catalog->>'combat_sha'
 from jsonb_to_recordset(p_catalog->'species') as x(species_id text,rarity text);
end; $$;
create function public.gensrpg_capture_publish_starter_catalog(p_room uuid,p_catalog jsonb)
returns void language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.publish_starter_catalog(p_room,p_catalog)
$$;
revoke all on function public.gensrpg_capture_publish_starter_catalog,gensrpg_capture_private.publish_starter_catalog from public,anon,authenticated;
grant execute on function public.gensrpg_capture_publish_starter_catalog,gensrpg_capture_private.publish_starter_catalog to service_role;

-- One catalog activation per official release. New shared setups inherit a
-- snapshot, so updates cannot change species halfway through a room.
create table gensrpg_capture_private.current_starter_catalog (
 singleton boolean primary key default true check(singleton),
 catalog jsonb not null
);
alter table gensrpg_capture_private.current_starter_catalog enable row level security;
revoke all on gensrpg_capture_private.current_starter_catalog from public,anon,authenticated;

create function gensrpg_capture_private.activate_starter_catalog(p_catalog jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
 if (p_catalog->>'combat_sha' ~ '^[0-9a-f]{40}$' and jsonb_array_length(p_catalog->'species')>0) is not true
 or exists(select from jsonb_to_recordset(p_catalog->'species') as x(species_id text,rarity text)
 where nullif(trim(x.species_id),'') is null or nullif(trim(x.rarity),'') is null)
 or (select count(distinct x.species_id) from jsonb_to_recordset(p_catalog->'species') as x(species_id text))<>jsonb_array_length(p_catalog->'species')
 then raise exception 'Catalogue de départ invalide'; end if;
 insert into gensrpg_capture_private.current_starter_catalog(catalog) values(p_catalog)
 on conflict(singleton) do update set catalog=excluded.catalog;
end; $$;
revoke all on function gensrpg_capture_private.activate_starter_catalog from public,anon,authenticated;
grant execute on function gensrpg_capture_private.activate_starter_catalog to service_role;

create function gensrpg_capture_private.attach_starter_catalog()
returns trigger language plpgsql security definer set search_path='' as $$
declare release_document jsonb;
begin
 select catalog into release_document from gensrpg_capture_private.current_starter_catalog;
 if found then perform gensrpg_capture_private.publish_starter_catalog(new.room_id,release_document); end if;
 return new;
end; $$;
revoke all on function gensrpg_capture_private.attach_starter_catalog from public,anon,authenticated;
create trigger attach_starter_catalog after insert on public.gensrpg_capture_room_setups
 for each row execute function gensrpg_capture_private.attach_starter_catalog();

create function gensrpg_capture_private.arena_overview(p_room uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare titles jsonb;
begin
 if not gensrpg_capture_private.arena_member(p_room,auth.uid()) then raise exception 'Salon inaccessible'; end if;
 update gensrpg_capture_private.arena_challenges c set phase='ai'
 where c.room=p_room and auth.uid() in (c.challenger,c.defender) and c.phase='invited'
 and c.expires_at>clock_timestamp() and (c.invitation_until<=clock_timestamp() or not gensrpg_capture_private.arena_present(c.room,c.defender));
 select coalesce(jsonb_agg(jsonb_build_object(
 'id',a.id,'areaId',a.area_id,'buildingId',a.building_id,'champion',a.champion_name,'officialHeroId',a.champion_official_hero_id,
 'owned',a.champion_id=auth.uid(),'defense',case when a.champion_id=auth.uid() then a.defense end,
 'protectedUntil',a.protected_until,'revision',a.revision
 ) order by a.area_id,a.building_id),'[]'::jsonb) into titles
 from gensrpg_capture_private.champion_arenas a
 join public.gensrpg_capture_rooms r on r.owner_id=a.owner_id and r.adventure_session_id=a.session_id and r.world_id=a.world_id
 where r.id=p_room and a.champion_id is not null;
 return jsonb_build_object('refereeReady',exists(select from gensrpg_capture_private.arena_starter_catalog cat
 join gensrpg_capture_private.arena_service_presence w using(combat_sha) where cat.room_id=p_room and w.last_poll>clock_timestamp()-interval '30 seconds'),'currentAreaId',(select pos.area_id from public.gensrpg_capture_peer_positions pos
 join public.gensrpg_capture_rooms r on r.id=pos.room_id and r.world_id=pos.world_id and r.world_fingerprint=pos.world_fingerprint
 where pos.room_id=p_room and pos.user_id=auth.uid()),'titles',titles,'inbox',gensrpg_capture_private.arena_inbox(p_room),
 'eligibleIds',gensrpg_capture_private.arena_eligible_ids(p_room),'serverTime',statement_timestamp());
end; $$;
create function public.gensrpg_capture_arena_overview(p_room uuid) returns jsonb
language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_overview(p_room)
$$;
revoke all on function gensrpg_capture_private.arena_overview,public.gensrpg_capture_arena_overview from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_overview,public.gensrpg_capture_arena_overview to authenticated;

create function gensrpg_capture_private.arena_edit_defense(p_room uuid,p_title uuid,p_revision bigint,p_members text[]) returns void
language plpgsql security definer set search_path='' as $$
declare title gensrpg_capture_private.champion_arenas; team jsonb;
begin
 select a.* into strict title from gensrpg_capture_private.champion_arenas a
 join public.gensrpg_capture_rooms r on r.owner_id=a.owner_id and r.adventure_session_id=a.session_id and r.world_id=a.world_id
 where r.id=p_room and a.id=p_title and a.champion_id=auth.uid() and gensrpg_capture_private.arena_member(p_room,auth.uid())
 for update of a;
 if p_members is null or cardinality(p_members) not between 1 and 6 or
 (select count(distinct id) from unnest(p_members) id)<>cardinality(p_members) then raise exception 'Défense invalide'; end if;
 select jsonb_agg(c.creature order by u.ord) into team from unnest(p_members) with ordinality u(id,ord)
 join gensrpg_capture_private.registered_creatures c on c.instance_id=u.id
 where c.owner_id=title.owner_id and c.session_id=title.session_id and c.world_id=title.world_id and c.player=auth.uid();
 if team is null or jsonb_array_length(team)<>cardinality(p_members) then raise exception 'Acquisition non vérifiée'; end if;
 if title.defense=team then return; end if;
 if title.revision is distinct from p_revision then raise exception 'Titre modifié, actualise les arènes'; end if;
 if exists(select from gensrpg_capture_private.arena_challenges where arena=title.id
 and phase in ('invited','live','ai','won') and expires_at>clock_timestamp() and gensrpg_capture_private.arena_member(room,challenger))
 then raise exception 'Défi en cours'; end if;
 update gensrpg_capture_private.champion_arenas set defense=team,revision=revision+1 where id=title.id;
end; $$;
create function public.gensrpg_capture_arena_edit_defense(p_room uuid,p_title uuid,p_revision bigint,p_members text[]) returns void
language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_edit_defense(p_room,p_title,p_revision,p_members)
$$;
revoke all on function gensrpg_capture_private.arena_edit_defense,public.gensrpg_capture_arena_edit_defense from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_edit_defense,public.gensrpg_capture_arena_edit_defense to authenticated;

create function gensrpg_capture_private.arena_match_context(p_challenge uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('challengeId',c.id,'phase',c.phase,'challenger',c.challenger,
  'defender',c.defender,'defense',c.defense,'challengerTeam',c.challenger_team,
  'rules',setup.rules,'combatSha',catalog.combat_sha,'expiresAt',c.expires_at)
 from gensrpg_capture_private.arena_challenges c
 join public.gensrpg_capture_rooms r on r.id=c.room and r.open
 join public.gensrpg_capture_room_setups setup on setup.room_id=c.room and setup.host_session_id=r.adventure_session_id
 join lateral(select distinct x.combat_sha from gensrpg_capture_private.arena_starter_catalog x where x.room_id=c.room) catalog on true
 where c.id=p_challenge and c.phase in ('live','ai') and c.expires_at>statement_timestamp()
 and gensrpg_capture_private.arena_member(c.room,c.challenger)
$$;
create function public.gensrpg_capture_arena_match_context(p_challenge uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_match_context(p_challenge)
$$;
revoke all on function gensrpg_capture_private.arena_match_context,public.gensrpg_capture_arena_match_context from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_match_context,public.gensrpg_capture_arena_match_context to service_role;

create table gensrpg_capture_private.arena_matches (
 challenge uuid primary key references gensrpg_capture_private.arena_challenges on delete cascade,
 lease uuid not null default gen_random_uuid(), lease_until timestamptz not null,
 display jsonb, consumed bigint not null default 0
);
create table gensrpg_capture_private.arena_commands (
 seq bigint generated always as identity primary key,
 challenge uuid not null references gensrpg_capture_private.arena_matches on delete cascade,
 player uuid not null references auth.users on delete cascade, request uuid not null,
 skill text not null check(length(skill) between 1 and 200),
 unique(challenge,player,request)
);
alter table gensrpg_capture_private.arena_matches enable row level security;
alter table gensrpg_capture_private.arena_commands enable row level security;
revoke all on gensrpg_capture_private.arena_matches,gensrpg_capture_private.arena_commands from public,anon,authenticated;

create function gensrpg_capture_private.arena_take_match(p_sha text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare id uuid; ticket uuid; ctx jsonb;
begin
 insert into gensrpg_capture_private.arena_service_presence values(p_sha,clock_timestamp())
 on conflict(combat_sha) do update set last_poll=excluded.last_poll;
 -- A worker crash voids the uncompleted match. No replay or inferred victory.
 update gensrpg_capture_private.arena_challenges c set phase='expired'
 from gensrpg_capture_private.arena_matches m where c.id=m.challenge and c.phase in ('live','ai') and m.lease_until<=clock_timestamp();
 update gensrpg_capture_private.arena_challenges c set phase='ai'
 where c.phase='invited' and c.expires_at>clock_timestamp() and
 (c.invitation_until<=clock_timestamp() or not gensrpg_capture_private.arena_present(c.room,c.defender));
 select c.id into id from gensrpg_capture_private.arena_challenges c
 where c.phase in ('ai','live') and c.expires_at>clock_timestamp()
 and exists(select from gensrpg_capture_private.arena_starter_catalog cat where cat.room_id=c.room and cat.combat_sha=p_sha)
 and gensrpg_capture_private.arena_member(c.room,c.challenger)
 and not exists(select from gensrpg_capture_private.arena_matches m where m.challenge=c.id)
 order by c.expires_at,c.id limit 1 for update of c skip locked;
 if id is null then return null; end if;
 ctx=gensrpg_capture_private.arena_match_context(id);
 if ctx is null then return null; end if;
 insert into gensrpg_capture_private.arena_matches(challenge,lease_until)
 values(id,clock_timestamp()+interval '30 seconds') returning lease into ticket;
 return jsonb_build_object('lease',ticket,'context',ctx);
end; $$;
create function public.gensrpg_capture_arena_take_match(p_sha text) returns jsonb
language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_take_match(p_sha)
$$;
revoke all on function gensrpg_capture_private.arena_take_match,public.gensrpg_capture_arena_take_match from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_take_match,public.gensrpg_capture_arena_take_match to service_role;

create function gensrpg_capture_private.arena_command(p_challenge uuid,p_request uuid,p_skill text) returns bigint
language plpgsql security definer set search_path='' as $$
declare c gensrpg_capture_private.arena_challenges; m gensrpg_capture_private.arena_matches; previous gensrpg_capture_private.arena_commands; command_seq bigint;
begin
 select * into strict c from gensrpg_capture_private.arena_challenges where id=p_challenge;
 if not gensrpg_capture_private.arena_member(c.room,auth.uid()) or
 (auth.uid()<>c.challenger and (c.phase<>'live' or c.defender is distinct from auth.uid()))
 then raise exception 'Participant interdit'; end if;
 select * into strict m from gensrpg_capture_private.arena_matches where challenge=c.id for update;
 select * into previous from gensrpg_capture_private.arena_commands where challenge=c.id and player=auth.uid() and request=p_request;
 if found then
  if previous.skill<>p_skill then raise exception 'Demande déjà utilisée'; end if;
  return previous.seq;
 end if;
 if m.lease_until<=clock_timestamp() or c.expires_at<=clock_timestamp() or c.phase not in ('ai','live')
 then raise exception 'Combat terminé'; end if;
 if not coalesce(m.display->'actions'->auth.uid()::text ? p_skill,false) then raise exception 'Compétence indisponible'; end if;
 if exists(select from gensrpg_capture_private.arena_commands where challenge=c.id and player=auth.uid() and seq>m.consumed)
 then raise exception 'Action en attente'; end if;
 insert into gensrpg_capture_private.arena_commands(challenge,player,request,skill) values(c.id,auth.uid(),p_request,p_skill) returning seq into command_seq;
 return command_seq;
end; $$;
create function public.gensrpg_capture_arena_command(p_challenge uuid,p_request uuid,p_skill text) returns bigint
language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_command(p_challenge,p_request,p_skill)
$$;
revoke all on function gensrpg_capture_private.arena_command,public.gensrpg_capture_arena_command from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_command,public.gensrpg_capture_arena_command to authenticated;

create function gensrpg_capture_private.arena_exchange(p_challenge uuid,p_lease uuid,p_consumed bigint,p_display jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m gensrpg_capture_private.arena_matches; commands jsonb;
begin
 select * into strict m from gensrpg_capture_private.arena_matches where challenge=p_challenge and lease=p_lease for update;
 if m.lease_until<=clock_timestamp() or not exists(select from gensrpg_capture_private.arena_challenges c where c.id=p_challenge
 and c.phase in ('ai','live') and c.expires_at>clock_timestamp() and gensrpg_capture_private.arena_member(c.room,c.challenger))
 then raise exception 'Combat expiré'; end if;
 if p_consumed<m.consumed or (p_consumed<>m.consumed and not exists(select from gensrpg_capture_private.arena_commands
 where challenge=p_challenge and seq=p_consumed)) then raise exception 'Séquence inconnue'; end if;
 update gensrpg_capture_private.arena_matches set display=p_display,consumed=p_consumed,lease_until=clock_timestamp()+interval '30 seconds' where challenge=p_challenge;
 select coalesce(jsonb_agg(jsonb_build_object('seq',seq,'player',player,'skill',skill) order by seq),'[]'::jsonb) into commands
 from gensrpg_capture_private.arena_commands where challenge=p_challenge and seq>p_consumed;
 return commands;
end; $$;
create function public.gensrpg_capture_arena_exchange(p_challenge uuid,p_lease uuid,p_consumed bigint,p_display jsonb) returns jsonb
language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_exchange(p_challenge,p_lease,p_consumed,p_display)
$$;
revoke all on function gensrpg_capture_private.arena_exchange,public.gensrpg_capture_arena_exchange from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_exchange,public.gensrpg_capture_arena_exchange to service_role;

create function gensrpg_capture_private.arena_finish_match(p_challenge uuid,p_lease uuid,p_verdict text) returns void
language plpgsql security definer set search_path='' as $$
declare c gensrpg_capture_private.arena_challenges;
begin
 select * into strict c from gensrpg_capture_private.arena_challenges where id=p_challenge for update;
 perform 1 from gensrpg_capture_private.arena_matches where challenge=c.id and lease=p_lease and lease_until>clock_timestamp() for update;
 if not found then raise exception 'Combat expiré'; end if;
 if p_verdict='expired' and c.phase in ('ai','live','expired') then
  update gensrpg_capture_private.arena_challenges set phase='expired' where id=c.id;
 elsif p_verdict in ('won','lost') then
  perform gensrpg_capture_private.arena_verified_result(c.id,p_verdict='won',case when p_verdict='won' then c.challenger_team end);
 else raise exception 'Verdict invalide'; end if;
end; $$;
create function public.gensrpg_capture_arena_finish_match(p_challenge uuid,p_lease uuid,p_verdict text) returns void
language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_finish_match(p_challenge,p_lease,p_verdict)
$$;
revoke all on function gensrpg_capture_private.arena_finish_match,public.gensrpg_capture_arena_finish_match from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_finish_match,public.gensrpg_capture_arena_finish_match to service_role;

create function gensrpg_capture_private.arena_match_view(p_challenge uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c gensrpg_capture_private.arena_challenges; view jsonb;
begin
 select * into strict c from gensrpg_capture_private.arena_challenges where id=p_challenge;
 if not gensrpg_capture_private.arena_member(c.room,auth.uid()) or
 (c.challenger<>auth.uid() and c.defender is distinct from auth.uid()) then raise exception 'Participant interdit'; end if;
 select display into view from gensrpg_capture_private.arena_matches where challenge=c.id;
 return jsonb_build_object('phase',c.phase,'state',view-'actions','skills',coalesce(view->'actions'->auth.uid()::text,'[]'::jsonb));

end; $$;
create function public.gensrpg_capture_arena_match_view(p_challenge uuid) returns jsonb
language sql security invoker set search_path='' as $$
 select gensrpg_capture_private.arena_match_view(p_challenge)
$$;
revoke all on function gensrpg_capture_private.arena_match_view,public.gensrpg_capture_arena_match_view from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_match_view,public.gensrpg_capture_arena_match_view to authenticated;

create function gensrpg_capture_private.arena_heartbeat(p_room uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not gensrpg_capture_private.arena_member(p_room,auth.uid()) then raise exception 'Salon inaccessible'; end if;
 insert into gensrpg_capture_private.arena_presence(room_id,player,last_seen) values(p_room,auth.uid(),clock_timestamp())
 on conflict(room_id,player) do update set last_seen=excluded.last_seen;
 return gensrpg_capture_private.arena_inbox(p_room);
end; $$;
create function public.gensrpg_capture_arena_heartbeat(p_room uuid) returns jsonb
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_heartbeat(p_room) $$;
revoke all on function gensrpg_capture_private.arena_heartbeat,public.gensrpg_capture_arena_heartbeat from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_heartbeat,public.gensrpg_capture_arena_heartbeat to authenticated;

create function gensrpg_capture_private.arena_reward_periods(r gensrpg_capture_private.arena_reigns)
returns bigint language sql stable set search_path='' as $$
 select greatest(0,floor(extract(epoch from (coalesce(r.ended_at,statement_timestamp())-r.acquired_at))/(r.minutes*60))::bigint)
$$;
revoke all on function gensrpg_capture_private.arena_reward_periods from public,anon,authenticated;

create function gensrpg_capture_private.arena_reward_list(p_room uuid,p_save text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not gensrpg_capture_private.arena_member(p_room,auth.uid()) then raise exception 'Salon inaccessible'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('reign',m.id,'buildingId',a.building_id,
 'minutes',m.minutes,'through',gensrpg_capture_private.arena_reward_periods(m),'claimed',m.claimed,
 'reward',m.reward,'pending',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'periods',p.periods)),'[]')
 from gensrpg_capture_private.arena_prizes p where p.reign=m.id and p.save_id=p_save and not p.acknowledged)
 ) order by m.acquired_at),'[]') into result
 from public.gensrpg_capture_rooms r join gensrpg_capture_private.champion_arenas a on a.owner_id=r.owner_id and a.session_id=r.adventure_session_id and a.world_id=r.world_id
 join gensrpg_capture_private.arena_reigns m on m.arena=a.id
 where r.id=p_room and m.champion=auth.uid() and (m.ended_at is null or m.claimed<gensrpg_capture_private.arena_reward_periods(m)
 or exists(select from gensrpg_capture_private.arena_prizes p where p.reign=m.id and p.save_id=p_save and not p.acknowledged));
 return result;
end; $$;
create function public.gensrpg_capture_arena_reward_list(p_room uuid,p_save text) returns jsonb
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_reward_list(p_room,p_save) $$;
revoke all on function gensrpg_capture_private.arena_reward_list,public.gensrpg_capture_arena_reward_list from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_reward_list,public.gensrpg_capture_arena_reward_list to authenticated;

create function gensrpg_capture_private.arena_reward_collect(p_room uuid,p_reign uuid,p_through bigint,p_save text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m gensrpg_capture_private.arena_reigns; p gensrpg_capture_private.arena_prizes;
begin
 if not gensrpg_capture_private.arena_member(p_room,auth.uid()) then raise exception 'Salon inaccessible'; end if;
 select m0.* into strict m from gensrpg_capture_private.arena_reigns m0
 join gensrpg_capture_private.champion_arenas a on a.id=m0.arena
 join public.gensrpg_capture_rooms r on a.owner_id=r.owner_id and a.session_id=r.adventure_session_id and a.world_id=r.world_id
 where r.id=p_room and m0.id=p_reign and m0.champion=auth.uid() for update of m0;
 select * into p from gensrpg_capture_private.arena_prizes where reign=m.id and through_period=p_through;
 if found then
  if p.save_id<>p_save then raise exception 'Récompense déjà attribuée'; end if;
 else
  if p_through is null or p_through<=m.claimed or p_through>gensrpg_capture_private.arena_reward_periods(m)
  then raise exception 'Période indisponible'; end if;
  insert into gensrpg_capture_private.arena_prizes(reign,through_period,periods,save_id)
  values(m.id,p_through,p_through-m.claimed,p_save) returning * into p;
  update gensrpg_capture_private.arena_reigns set claimed=p_through where id=m.id;
 end if;
 return jsonb_build_object('id',p.id,'periods',p.periods);
end; $$;
create function public.gensrpg_capture_arena_reward_collect(p_room uuid,p_reign uuid,p_through bigint,p_save text) returns jsonb
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_reward_collect(p_room,p_reign,p_through,p_save) $$;
revoke all on function gensrpg_capture_private.arena_reward_collect,public.gensrpg_capture_arena_reward_collect from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_reward_collect,public.gensrpg_capture_arena_reward_collect to authenticated;

create function gensrpg_capture_private.arena_reward_ack(p_prize uuid,p_save text) returns void
language plpgsql security definer set search_path='' as $$
begin
 update gensrpg_capture_private.arena_prizes p set acknowledged=true from gensrpg_capture_private.arena_reigns m
 where p.reign=m.id and m.champion=auth.uid() and p.id=p_prize and p.save_id=p_save;
 if not found then raise exception 'Récompense indisponible'; end if;
end; $$;
create function public.gensrpg_capture_arena_reward_ack(p_prize uuid,p_save text) returns void
language sql security invoker set search_path='' as $$ select gensrpg_capture_private.arena_reward_ack(p_prize,p_save) $$;
revoke all on function gensrpg_capture_private.arena_reward_ack,public.gensrpg_capture_arena_reward_ack from public,anon,authenticated;
grant execute on function gensrpg_capture_private.arena_reward_ack,public.gensrpg_capture_arena_reward_ack to authenticated;
