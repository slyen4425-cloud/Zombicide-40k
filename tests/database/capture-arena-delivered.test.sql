begin;
insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
set local role authenticated;
select room_id as room, room_code as code from public.gensrpg_capture_create_room('session-a',3,false,
 '{"editProgression":false,"editRewards":false,"editWorld":false,"allocateOwnCreatureStats":false}','Léa') \gset
reset role;
update public.gensrpg_capture_rooms set world_id='map',world_fingerprint='world-fingerprint' where id=:'room';
insert into public.gensrpg_capture_room_world_documents(room_id,world_id,world_fingerprint,document_text)
values(:'room','map','world-fingerprint',
 '{"id":"map","areas":[{"id":"ville","objects":[{"id":"gym","overrides":{"championArena":{"interiorId":"hall","guardianId":"coach","protectionMinutes":15}}}]},{"id":"hall","kind":"interior","actors":[{"id":"coach","npc":{"kind":"trainer","trainerRoster":[{"creatureId":"frog","level":4}]}}]}],"portals":[{"enabled":true,"sourceAreaId":"ville","targetAreaId":"hall","trigger":{"kind":"object-anchor","objectId":"gym"}}]}');

insert into public.gensrpg_capture_room_setups(room_id,host_session_id,rules,starter_count,camera_policy)
values(:'room','session-a','{"schema":"gensrpg-capture-adventure-rules-v1","version":1,"starterSelection":{"startLevel":2,"allowAllRarities":true},"progression":{"maxLevel":10}}',1,'{}');
select species_id from gensrpg_capture_private.arena_starter_catalog where room_id=:'room' order by (species_id='crea_nat_1') desc,species_id limit 1 \gset
update public.gensrpg_capture_room_world_documents
set document_text=jsonb_set(document_text::jsonb,'{areas,1,actors,0,npc,trainerRoster,0,creatureId}',to_jsonb((select species_id from gensrpg_capture_private.arena_starter_catalog where room_id=:'room' order by (species_id='crea_mossback') desc,species_id limit 1)))::text
where room_id=:'room';
select combat_sha from gensrpg_capture_private.arena_starter_catalog where room_id=:'room' limit 1 \gset
set local role service_role;
select public.gensrpg_capture_arena_take_match(:'combat_sha');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
select * from public.gensrpg_capture_join_room(:'code','Noé');
select public.gensrpg_capture_report_position(:'room','map','world-fingerprint','hall',1,1,0);
select public.gensrpg_capture_issue_starters(:'room',array[:'species_id'])->0->>'instanceId' as issued \gset
select public.gensrpg_capture_arena_open(:'room','ville','gym',gen_random_uuid(),array[:'issued']) as challenge \gset
select set_config('arena.test_challenge',:'challenge',true);
do $$begin
 if has_function_privilege(current_user,'public.gensrpg_capture_arena_match_context(uuid)','execute') then raise exception 'Contexte arbitre exposé'; end if;
end$$;
reset role;
set local role service_role;
do $$declare ctx jsonb=public.gensrpg_capture_arena_match_context(current_setting('arena.test_challenge')::uuid);
begin
 if ctx->>'phase' is distinct from 'ai' or ctx->'defender' is distinct from 'null'::jsonb or ctx#>>'{defense,npc,kind}' is distinct from 'trainer'
 or ctx#>>'{challengerTeam,0,level}' is distinct from '2' or ctx->>'combatSha' is null then raise exception 'Contexte arbitre incomplet'; end if;
end$$;
reset role;
select challenger_team->0->>'instanceId'=:'issued' and challenger_team->0->>'speciesId'=:'species_id'
 and challenger_team->0->>'level'='2' and phase='ai' as valid
 from gensrpg_capture_private.arena_challenges where id=:'challenge' \gset
\if :valid
\else
 select 1/0;
\endif
\if :{?worker_fixture}
 commit;
\else
 rollback;
\endif
