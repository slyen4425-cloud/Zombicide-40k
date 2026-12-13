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
 '{"id":"map","areas":[{"id":"ville","objects":[{"id":"gym","overrides":{"championArena":{"interiorId":"hall","guardianId":"coach","protectionMinutes":15,"rewardIntervalMinutes":10}}}]},{"id":"hall","kind":"interior","actors":[{"id":"coach","npc":{"kind":"trainer","trainerReward":{"currency":7,"items":[]},"trainerRoster":[{"creatureId":"frog","level":4}]}}]}],"portals":[{"enabled":true,"sourceAreaId":"ville","targetAreaId":"hall","trigger":{"kind":"object-anchor","objectId":"gym"}}]}');
set local role authenticated;
reset role;
set local role service_role;
select gensrpg_capture_private.activate_starter_catalog(
 '{"combat_sha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","species":[{"species_id":"frog","rarity":"rare"},{"species_id":"bird","rarity":"rare"},{"species_id":"dragon","rarity":"mythic"}]}');
reset role;
insert into public.gensrpg_capture_room_setups(room_id,host_session_id,rules,starter_count,camera_policy)
values(:'room','session-a','{"schema":"gensrpg-capture-adventure-rules-v1","version":1,"starterSelection":{"startLevel":3},"progression":{"maxLevel":10}}',2,'{}');
set local role service_role;
select public.gensrpg_capture_register_acquisition(:'room',auth.uid(),'event-1','{"instanceId":"frog-1","speciesId":"frog","level":4}');
reset role;
set local role authenticated;
select set_config('arena.test_room',:'room',true);
do $$
declare
 room_id uuid=current_setting('arena.test_room')::uuid;
begin
 if public.gensrpg_capture_arena_eligible_ids(room_id) is distinct from array['frog-1'] then
  raise exception 'Sélection admissible incorrecte';
 end if;
 begin
  perform public.gensrpg_capture_arena_open(room_id,'ville','gym','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',array['frog-1','legacy-1']);
  raise exception 'Équipe mixte admise';
 exception when raise_exception then
  if sqlerrm<>'Acquisition non vérifiée' then raise; end if;
 end;
 if public.gensrpg_capture_arena_inbox(room_id)<>'[]'::jsonb then raise exception 'Défi créé après refus'; end if;
end$$;
select public.gensrpg_capture_report_position(:'room','map','world-fingerprint','hall',1,1,0);
do $$begin
 begin perform public.gensrpg_capture_arena_open(current_setting('arena.test_room')::uuid,'ville','gym',gen_random_uuid(),array['frog-1']);
 raise exception 'Défi sans arbitre'; exception when raise_exception then if sqlerrm<>'Arbitre indisponible pour ce monde' then raise; end if; end;
end$$;
reset role;
set local role service_role;
select public.gensrpg_capture_arena_take_match(repeat('a',40));
reset role;
set local role authenticated;
select public.gensrpg_capture_arena_open(:'room','ville','gym','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',array['frog-1']) as challenge \gset
select set_config('arena.test_challenge',:'challenge',true),set_config('arena.test_room',:'room',true);
do $$begin
 if has_function_privilege(current_user,'public.gensrpg_capture_arena_verified_result(uuid,boolean,jsonb)','execute')
 or has_table_privilege(current_user,'gensrpg_capture_private.champion_arenas','update') then raise exception 'permission de transfert exposée';end if;
 begin
  perform public.gensrpg_capture_arena_claim(current_setting('arena.test_challenge')::uuid,array['frog-1']);
  raise exception 'titre attribué avant arbitrage';
 exception when raise_exception then if sqlerrm<>'Créature indisponible' and sqlerrm<>'Victoire vérifiée requise' then raise; end if; end;
end$$;
reset role;
set local role service_role;
select public.gensrpg_capture_arena_verified_result(:'challenge',true,'[{"instanceId":"frog-1","speciesId":"frog","level":4}]');
reset role;
do $$begin if exists(select from gensrpg_capture_private.champion_arenas where champion_id is not null) then raise exception 'victoire seule a attribué le titre';end if;end$$;
set local role authenticated;
do $$begin
 begin
 perform public.gensrpg_capture_arena_claim(current_setting('arena.test_challenge')::uuid,array['frog-1'],'Héros Léa','https://foreign.test/skin.png');
 raise exception 'URL arbitraire admise';
 exception when raise_exception then if sqlerrm<>'Modèle officiel invalide' then raise;end if;end;
end$$;
select public.gensrpg_capture_arena_claim(:'challenge',array['frog-1'],'Héros Léa','hero.official.02_heros_vert') as until \gset
select public.gensrpg_capture_arena_heartbeat(:'room');
select public.gensrpg_capture_arena_claim(:'challenge',array['frog-1'],'Héros Léa','hero.official.02_heros_vert')=:'until'::timestamptz as same_deadline \gset
\if :same_deadline
\else
 select 1/0;
\endif
do $$begin
 begin
 perform public.gensrpg_capture_arena_claim(current_setting('arena.test_challenge')::uuid,array['frog-1'],'Autre héros','hero.official.01_heros_bleu');
 raise exception 'Identité modifiée par replay';
 exception when raise_exception then if sqlerrm<>'Identité du champion déjà enregistrée' then raise;end if;end;
end$$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
select * from public.gensrpg_capture_join_room(:'code','Noé');
select public.gensrpg_capture_report_position(:'room','map','world-fingerprint','hall',1,1,0);
reset role;
set local role service_role;
select public.gensrpg_capture_register_acquisition(:'room',auth.uid(),'event-2','{"instanceId":"frog-2","speciesId":"frog","level":4}');
reset role;
set local role authenticated;

do $$begin
 if public.gensrpg_capture_arena_eligible_ids(current_setting('arena.test_room')::uuid) is distinct from array['frog-2'] then raise exception 'Sélection étrangère'; end if;
 if has_function_privilege(current_user,'public.gensrpg_capture_register_acquisition(uuid,uuid,text,jsonb)','execute') then raise exception 'Inscription exposée'; end if;
 begin
 perform public.gensrpg_capture_arena_open(current_setting('arena.test_room')::uuid,'ville','gym',gen_random_uuid(),array['frog-1']);
 raise exception 'Créature étrangère admise';
 exception when raise_exception then if sqlerrm<>'Acquisition non vérifiée' then raise; end if; end;
end$$;
do $$begin
 begin perform public.gensrpg_capture_arena_open(current_setting('arena.test_room')::uuid,'ville','gym',gen_random_uuid(),array['frog-2']);
 raise exception 'protection ignorée';
 exception when raise_exception then if sqlerrm<>'Cette arène est protégée' then raise;end if;end;
end$$;
reset role;
update gensrpg_capture_private.champion_arenas set acquired_at=now()-interval '16 minutes',protected_until=now();
set local role authenticated;
select public.gensrpg_capture_arena_open(:'room','ville','gym',gen_random_uuid(),array['frog-2']) as second \gset
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
select public.gensrpg_capture_arena_reply(:'second',false)='ai' as ai \gset
\if :ai
\else
 select 1/0;
\endif
reset role;
do $$begin if (select count(*) from gensrpg_capture_private.champion_arenas where revision=1)<>1 then raise exception 'le refus a transféré le titre';end if;end$$;

set local role service_role;
select public.gensrpg_capture_arena_verified_result(:'second',false,null);
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
select public.gensrpg_capture_arena_open(:'room','ville','gym',gen_random_uuid(),array['frog-2']) as third \gset
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
do $$declare inbox jsonb;
begin
 inbox=public.gensrpg_capture_arena_inbox(current_setting('arena.test_room')::uuid);
 if jsonb_array_length(inbox)<>1 or inbox->0->>'phase' is distinct from 'invited' then raise exception 'Invitation absente'; end if;
 if public.gensrpg_capture_arena_reply((inbox->0->>'challengeId')::uuid,true) is distinct from 'live' then raise exception 'Acceptation perdue'; end if;
end$$;
reset role;
do $$begin
 if (select count(*) from gensrpg_capture_private.arena_challenges c join gensrpg_capture_private.champion_arenas a on a.id=c.arena
 where c.phase in ('lost','live') and c.defense=a.defense and a.revision=1)<>2 then raise exception 'Défense différente entre IA et direct'; end if;
end$$;

set local role service_role;
select gensrpg_capture_private.activate_starter_catalog('{"combat_sha":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","species":[{"species_id":"bird","rarity":"rare"}]}');
reset role;
set local role authenticated;
do $$
declare room uuid=current_setting('arena.test_room')::uuid; team jsonb; before_ids text[];
begin
 if has_function_privilege(current_user,'public.gensrpg_capture_publish_starter_catalog(uuid,jsonb)','execute') then raise exception 'Publication exposée'; end if;
 before_ids=public.gensrpg_capture_arena_eligible_ids(room);
 begin
  perform public.gensrpg_capture_issue_starters(room,array['frog','dragon']);
  raise exception 'Espèce interdite attribuée';
 exception when raise_exception then if sqlerrm<>'Espèce de départ indisponible' then raise; end if; end;
 if before_ids is distinct from public.gensrpg_capture_arena_eligible_ids(room) then raise exception 'Attribution partielle'; end if;
 team=public.gensrpg_capture_issue_starters(room,array['frog','bird']);
 if jsonb_array_length(team) is distinct from 2 or team->0->>'level' is distinct from '3'
 or team->1->>'speciesId' is distinct from 'bird' or cardinality(public.gensrpg_capture_arena_eligible_ids(room))<>cardinality(before_ids)+2
 or team is distinct from public.gensrpg_capture_issue_starters(room,array['frog','bird']) then raise exception 'Attribution incorrecte'; end if;
 begin
  perform public.gensrpg_capture_issue_starters(room,array['bird','frog']);
  raise exception 'Deuxième attribution';
 exception when raise_exception then if sqlerrm<>'Équipe déjà attribuée' then raise; end if; end;
end$$;

reset role;
set local role service_role;
select public.gensrpg_capture_arena_verified_result(:'third',false,null);
reset role;
set local role authenticated;
do $$
declare room uuid=current_setting('arena.test_room')::uuid;
 title jsonb=public.gensrpg_capture_arena_overview(room)->'titles'->0;
 next_title jsonb;
 ids text[]=public.gensrpg_capture_arena_eligible_ids(room);
begin
 if title->>'champion' is distinct from 'Héros Léa' or title->>'officialHeroId' is distinct from 'hero.official.02_heros_vert' or title->>'owned' is distinct from 'true' then raise exception 'Champion absent'; end if;
 perform public.gensrpg_capture_arena_edit_defense(room,(title->>'id')::uuid,1,ids);
 next_title=public.gensrpg_capture_arena_overview(room)->'titles'->0;
 if next_title->'protectedUntil' is distinct from title->'protectedUntil' or jsonb_array_length(next_title->'defense') is distinct from cardinality(ids)
 then raise exception 'Modification incorrecte'; end if;
end$$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
do $$
declare room uuid=current_setting('arena.test_room')::uuid;
 title jsonb=public.gensrpg_capture_arena_overview(room)->'titles'->0;
begin
 if title->>'owned' is distinct from 'false' or title->>'defense' is not null then raise exception 'Défense privée exposée'; end if;
 if title->>'champion' is distinct from 'Héros Léa' or title->>'officialHeroId' is distinct from 'hero.official.02_heros_vert' then raise exception 'Identité du champion non partagée'; end if;
 begin
 perform public.gensrpg_capture_arena_edit_defense(room,(title->>'id')::uuid,2,array['frog-2']);
 raise exception 'Modification étrangère';
 exception when no_data_found then null; end;
end$$;
reset role;
update gensrpg_capture_private.arena_reigns set acquired_at=now()-interval '25 minutes';
set local role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
do $$declare room uuid=current_setting('arena.test_room')::uuid;
 item jsonb=public.gensrpg_capture_arena_reward_list(room,'save-one')->0;
 prize jsonb;
begin
 if item->>'through' is distinct from '2' then raise exception 'Échéance incorrecte'; end if;
 prize=public.gensrpg_capture_arena_reward_collect(room,(item->>'reign')::uuid,2,'save-one');
 if prize->>'periods' is distinct from '2' or prize is distinct from
 public.gensrpg_capture_arena_reward_collect(room,(item->>'reign')::uuid,2,'save-one') then raise exception 'Attribution double'; end if;
 begin perform public.gensrpg_capture_arena_reward_collect(room,(item->>'reign')::uuid,2,'save-two');
 raise exception 'Deuxième sauvegarde créditée'; exception when raise_exception then if sqlerrm<>'Récompense déjà attribuée' then raise; end if; end;
 if public.gensrpg_capture_arena_reward_list(room,'save-one')#>>'{0,pending,0,id}' is distinct from prize->>'id' then raise exception 'Livraison perdue'; end if;
 perform public.gensrpg_capture_arena_reward_ack((prize->>'id')::uuid,'save-one');
 if public.gensrpg_capture_arena_reward_list(room,'save-one')#>'{0,pending}' is distinct from '[]'::jsonb then raise exception 'Livraison répétée'; end if;
end$$;
rollback;