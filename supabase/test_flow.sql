-- Prueba de extremo a extremo del esquema (se ejecuta como rol anon).
-- Uso: psql ... -f supabase/test_flow.sql
\set ON_ERROR_STOP 1
set role anon;
select create_group('Navidad', 30, '2026-12-24', 'Casa') as g \gset
select :'g'::jsonb->>'code' as code, :'g'::jsonb->>'admin_token' as tok \gset
select join_group(:'code', 'Ana', '1111')->>'participant_id' as ana \gset
select join_group(:'code', 'Luis', '2222')->>'participant_id' as luis \gset
select join_group(:'code', 'Marta', '3333')->>'participant_id' as marta \gset
select join_group(:'code', 'Pepe', '4444')->>'participant_id' as pepe \gset
select join_group(:'code', 'Juan', '5555')->>'participant_id' as juan \gset
-- no se pueden leer tablas directamente
do $$ begin perform 1 from public.assignments; raise exception 'FAIL: anon leyó tablas'; exception when insufficient_privilege then raise notice 'OK tablas protegidas'; end $$;
-- helpers no invocables
do $$ begin perform public._do_draw(gen_random_uuid()); raise exception 'FAIL helper'; exception when insufficient_privilege then raise notice 'OK helpers protegidos'; end $$;
select admin_add_exclusion(:'code', :'tok', :'ana'::uuid, :'luis'::uuid, true);
select participant_view(:'code', :'ana'::uuid, '9999')->>'error' as wrong_pin;
select admin_draw(:'code', :'tok');
select participant_view(:'code', :'ana'::uuid, '1111')->'target'->>'name' as ana_regala_a;
select participant_view(:'code', :'luis'::uuid, '2222')->'target'->>'name' as luis_regala_a;
select update_wishlist(:'code', :'marta'::uuid, '3333', '[{"title":"Libro","url":"https://x.com"},{"title":"Malo","url":"javascript:alert(1)"}]');
select send_message(:'code', :'ana'::uuid, '1111', 'target', 'Hola, ¿qué talla usas?');
select get_messages(:'code', :'ana'::uuid, '1111') as ana_msgs;
select admin_view(:'code', :'tok')->'participants' as admin_parts;
-- alguien se va -> re-sorteo con consentimiento
select admin_remove_participant(:'code', :'tok', :'pepe'::uuid);
select participant_view(:'code', :'ana'::uuid, '1111')->'redraw' as redraw;
select approve_redraw(:'code', :'ana'::uuid, '1111');
select approve_redraw(:'code', :'luis'::uuid, '2222');
select approve_redraw(:'code', :'marta'::uuid, '3333');
select approve_redraw(:'code', :'juan'::uuid, '5555') as last_vote;
select admin_reveal(:'code', :'tok');
select participant_view(:'code', :'marta'::uuid, '3333')->'reveal' as reveal;
-- año siguiente: importar y no repetir
select create_group('Navidad 2027', 30, null, null, :'code', :'tok') as g2 \gset
select admin_view(:'g2'::jsonb->>'code', :'g2'::jsonb->>'admin_token')->'exclusions' as excl2;

-- ===== Modo manual (sorteo hecho fuera de la app) =====
select create_group('Manual', null, null, null, null, null, 'manual') as m \gset
select :'m'::jsonb->>'code' as mc, :'m'::jsonb->>'admin_token' as mt \gset
select join_group(:'mc', 'Ana', '1111')->>'participant_id' as ma \gset
select join_group(:'mc', 'Luis', '2222', :'ma'::uuid) as luis_join \gset
select :'luis_join'::jsonb->>'participant_id' as ml \gset
select join_group(:'mc', 'Eva', '3333', :'ma'::uuid) as eva_conflict;
select (select p->>'id' from jsonb_array_elements(group_info(:'mc')->'participants') p where p->>'name' = 'Eva') as me \gset
select set_config('my.mc', :'mc', false), set_config('my.mt', :'mt', false) \gset x_
do $$ declare ok boolean := false; begin
  begin perform admin_close_manual(current_setting('my.mc'), current_setting('my.mt'));
  exception when others then ok := sqlerrm like 'Faltan%'; raise notice 'OK cierre bloqueado: %', sqlerrm; end;
  if not ok then raise exception 'FAIL: se cerró un grupo incompleto'; end if;
end $$;
select set_my_receiver(:'mc', :'ma'::uuid, '1111', :'me'::uuid);
select set_my_receiver(:'mc', :'me'::uuid, '3333', :'ml'::uuid);
select participant_view(:'mc', :'ma'::uuid, '1111')->'target'->>'name' as ana_manual_target;
select admin_view(:'mc', :'mt')->'participants' as manual_admin;
select admin_close_manual(:'mc', :'mt');
select send_message(:'mc', :'ml'::uuid, '2222', 'target', 'hola Ana');
select get_messages(:'mc', :'ma'::uuid, '1111')->'santa' as ana_santa_msgs;
select admin_reveal(:'mc', :'mt');
select participant_view(:'mc', :'ma'::uuid, '1111')->'reveal' as manual_reveal;
