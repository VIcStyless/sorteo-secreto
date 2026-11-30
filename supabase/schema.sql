-- =====================================================================
--  Sorteo Secreto · esquema de base de datos para Supabase (Postgres)
--
--  Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run.
--
--  Modelo de seguridad:
--   * Las tablas tienen RLS activado y NINGUNA política: el cliente
--     (clave anon) no puede leerlas ni escribirlas directamente.
--   * Todo el acceso pasa por funciones RPC "security definer" que
--     comprueban el PIN del participante o el token del organizador.
--   * Así nadie, ni siquiera el organizador, puede consultar quién
--     regala a quién hasta que el grupo se revela.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
--  Tablas
-- ---------------------------------------------------------------------
create table if not exists public.groups (
  id                uuid primary key default gen_random_uuid(),
  code              text unique not null,
  admin_token       text not null,
  name              text not null check (char_length(name) between 1 and 80),
  budget            numeric check (budget is null or budget >= 0),
  event_date        date,
  location          text check (location is null or char_length(location) <= 120),
  status            text not null default 'open'
                    check (status in ('open', 'drawn', 'redraw', 'revealed')),
  previous_group_id uuid references public.groups(id) on delete set null,
  created_at        timestamptz not null default now()
);

create table if not exists public.participants (
  id              uuid primary key default gen_random_uuid(),
  group_id        uuid not null references public.groups(id) on delete cascade,
  name            text not null check (char_length(name) between 1 and 40),
  pin_hash        text not null,
  failed_attempts int  not null default 0,
  wishlist        jsonb not null default '[]'::jsonb,
  viewed          boolean not null default false,
  bought          boolean not null default false,
  redraw_ok       boolean not null default false,
  created_at      timestamptz not null default now()
);
-- Modo del grupo: 'draw' = la app sortea; 'manual' = ya estaba sorteado y
-- cada participante indica a quién le tocó regalar.
alter table public.groups add column if not exists mode text not null default 'draw'
  check (mode in ('draw', 'manual'));

create unique index if not exists participants_group_name_uq
  on public.participants (group_id, lower(name));

create table if not exists public.exclusions (
  group_id    uuid not null references public.groups(id) on delete cascade,
  giver_id    uuid not null references public.participants(id) on delete cascade,
  receiver_id uuid not null references public.participants(id) on delete cascade,
  primary key (giver_id, receiver_id)
);

create table if not exists public.assignments (
  group_id    uuid not null references public.groups(id) on delete cascade,
  giver_id    uuid primary key references public.participants(id) on delete cascade,
  receiver_id uuid not null unique references public.participants(id) on delete cascade
);

create table if not exists public.messages (
  id          bigserial primary key,
  group_id    uuid not null references public.groups(id) on delete cascade,
  giver_id    uuid not null references public.participants(id) on delete cascade,
  receiver_id uuid not null references public.participants(id) on delete cascade,
  from_giver  boolean not null,
  body        text not null check (char_length(body) between 1 and 1000),
  created_at  timestamptz not null default now()
);
create index if not exists messages_pair_idx on public.messages (giver_id, receiver_id, id);

alter table public.groups       enable row level security;
alter table public.participants enable row level security;
alter table public.exclusions   enable row level security;
alter table public.assignments  enable row level security;
alter table public.messages     enable row level security;

revoke all on public.groups, public.participants, public.exclusions,
              public.assignments, public.messages from anon, authenticated;

-- ---------------------------------------------------------------------
--  Utilidades internas (no expuestas al cliente)
-- ---------------------------------------------------------------------
create or replace function public._random_code(len int)
returns text language plpgsql volatile
set search_path = public, extensions as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- sin 0/O/1/I
  result text := '';
  b bytea := gen_random_bytes(len);
begin
  for i in 0 .. len - 1 loop
    result := result || substr(alphabet, (get_byte(b, i) % length(alphabet)) + 1, 1);
  end loop;
  return result;
end $$;

create or replace function public._group(p_code text)
returns public.groups language plpgsql stable
set search_path = public, extensions as $$
declare g public.groups;
begin
  select * into g from public.groups where code = upper(trim(p_code));
  if not found then raise exception 'No existe ningún grupo con ese código'; end if;
  return g;
end $$;

create or replace function public._admin(p_code text, p_token text)
returns public.groups language plpgsql stable
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._group(p_code);
  if g.admin_token is distinct from p_token then
    raise exception 'Enlace de organizador no válido';
  end if;
  return g;
end $$;

-- Devuelve el participante si el PIN es correcto, o NULL.
-- No lanza excepción en caso de PIN incorrecto para que el contador de
-- intentos fallidos no se deshaga con el rollback.
create or replace function public._auth(p_code text, p_pid uuid, p_pin text)
returns public.participants language plpgsql volatile
set search_path = public, extensions as $$
declare
  g public.groups;
  p public.participants;
begin
  g := public._group(p_code);
  select * into p from public.participants where id = p_pid and group_id = g.id;
  if not found then
    raise exception 'Participante no encontrado en este grupo';
  end if;
  if p.failed_attempts >= 10 then
    raise exception 'Cuenta bloqueada por demasiados intentos. Pide al organizador que restablezca tu PIN';
  end if;
  if p.pin_hash <> crypt(coalesce(p_pin, ''), p.pin_hash) then
    update public.participants set failed_attempts = failed_attempts + 1 where id = p.id;
    return null;
  end if;
  if p.failed_attempts > 0 then
    update public.participants set failed_attempts = 0 where id = p.id;
  end if;
  return p;
end $$;

create or replace function public._check_pin(p_pin text)
returns void language plpgsql immutable as $$
begin
  if p_pin is null or p_pin !~ '^\d{4}$' then
    raise exception 'El PIN debe tener exactamente 4 dígitos';
  end if;
end $$;

-- Sorteo: permutación aleatoria sin autoasignaciones y respetando las
-- exclusiones. Prueba hasta 20.000 permutaciones (sobra para grupos de
-- tamaño humano). Devuelve false si no encuentra una válida.
create or replace function public._do_draw(p_group uuid)
returns boolean language plpgsql volatile
set search_path = public, extensions as $$
declare
  givers uuid[];
  receivers uuid[];
  excl text[];
  n int;
  ok boolean;
begin
  select array_agg(id order by id) into givers from public.participants where group_id = p_group;
  n := coalesce(array_length(givers, 1), 0);
  if n < 3 then
    raise exception 'Hacen falta al menos 3 participantes para el sorteo';
  end if;
  select coalesce(array_agg(giver_id::text || '>' || receiver_id::text), '{}')
    into excl from public.exclusions where group_id = p_group;

  for attempt in 1 .. 20000 loop
    select array_agg(x order by random()) into receivers from unnest(givers) as x;
    ok := true;
    for i in 1 .. n loop
      if givers[i] = receivers[i]
         or (givers[i]::text || '>' || receivers[i]::text) = any(excl) then
        ok := false;
        exit;
      end if;
    end loop;
    if ok then
      delete from public.assignments where group_id = p_group;
      delete from public.messages    where group_id = p_group;
      insert into public.assignments (group_id, giver_id, receiver_id)
        select p_group, givers[i], receivers[i] from generate_series(1, n) as i;
      update public.participants
         set viewed = false, bought = false, redraw_ok = false
       where group_id = p_group;
      return true;
    end if;
  end loop;
  return false;
end $$;

create or replace function public._participants_json(p_group uuid)
returns jsonb language sql stable
set search_path = public, extensions as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by created_at), '[]'::jsonb)
  from public.participants where group_id = p_group;
$$;

create or replace function public._group_json(g public.groups)
returns jsonb language sql stable
set search_path = public, extensions as $$
  select jsonb_build_object(
    'code', g.code, 'name', g.name, 'mode', g.mode, 'budget', g.budget,
    'event_date', g.event_date, 'location', g.location, 'status', g.status,
    'participants', public._participants_json(g.id)
  );
$$;

create or replace function public._clean_wishlist(p_items jsonb)
returns jsonb language plpgsql immutable as $$
declare
  result jsonb := '[]'::jsonb;
  item jsonb;
  t text;
  u text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then return result; end if;
  for item in select * from jsonb_array_elements(p_items) loop
    exit when jsonb_array_length(result) >= 5;
    t := left(trim(coalesce(item->>'title', '')), 120);
    u := left(trim(coalesce(item->>'url', '')), 500);
    if u <> '' and u !~* '^https?://' then u := ''; end if;
    if t <> '' then
      result := result || jsonb_build_array(jsonb_build_object('title', t, 'url', u));
    end if;
  end loop;
  return result;
end $$;

-- Modo manual: guarda a quién regala un participante. Devuelve un texto
-- de error, o NULL si todo ha ido bien.
create or replace function public._set_receiver(p_group uuid, p_giver uuid, p_receiver uuid)
returns text language plpgsql volatile
set search_path = public, extensions as $$
begin
  if p_receiver is null then
    delete from public.assignments where giver_id = p_giver;
    return null;
  end if;
  if p_receiver = p_giver then
    return 'No puedes ser tu propio amigo invisible';
  end if;
  if not exists (select 1 from public.participants where id = p_receiver and group_id = p_group) then
    return 'Esa persona no está en el grupo';
  end if;
  if exists (select 1 from public.assignments where receiver_id = p_receiver and giver_id <> p_giver) then
    return 'Esa persona ya la ha indicado otro participante. Revisad vuestro sorteo o avisad al organizador';
  end if;
  delete from public.assignments where giver_id = p_giver;
  insert into public.assignments (group_id, giver_id, receiver_id) values (p_group, p_giver, p_receiver);
  return null;
end $$;

-- ---------------------------------------------------------------------
--  API pública (RPC)
-- ---------------------------------------------------------------------

-- Crear grupo. Opcionalmente importa participantes de un grupo anterior
-- (con su código y token de organizador) y prohíbe repetir sus parejas.
drop function if exists public.create_group(text, numeric, date, text, text, text);
create or replace function public.create_group(
  p_name text, p_budget numeric default null, p_event_date date default null,
  p_location text default null, p_prev_code text default null, p_prev_token text default null,
  p_mode text default 'draw')
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare
  g public.groups;
  prev public.groups;
  new_code text;
begin
  if coalesce(p_mode, 'draw') not in ('draw', 'manual') then
    raise exception 'Modo de grupo no válido';
  end if;
  if p_prev_code is not null and trim(p_prev_code) <> '' then
    prev := public._admin(p_prev_code, p_prev_token);
  end if;

  loop
    new_code := public._random_code(6);
    exit when not exists (select 1 from public.groups where code = new_code);
  end loop;

  insert into public.groups (code, admin_token, name, budget, event_date, location, previous_group_id, mode)
  values (new_code, public._random_code(24), trim(p_name), p_budget, p_event_date,
          nullif(trim(coalesce(p_location, '')), ''), prev.id, coalesce(p_mode, 'draw'))
  returning * into g;

  if prev.id is not null then
    create temp table _map on commit drop as
      select p.id as old_id, gen_random_uuid() as new_id, p.name, p.pin_hash, p.created_at
      from public.participants p where p.group_id = prev.id;
    insert into public.participants (id, group_id, name, pin_hash, created_at)
      select new_id, g.id, name, pin_hash, created_at from _map;
    insert into public.exclusions (group_id, giver_id, receiver_id)
      select g.id, mg.new_id, mr.new_id
      from public.assignments a
      join _map mg on mg.old_id = a.giver_id
      join _map mr on mr.old_id = a.receiver_id
      where a.group_id = prev.id
    union
      select g.id, mg.new_id, mr.new_id
      from public.exclusions e
      join _map mg on mg.old_id = e.giver_id
      join _map mr on mr.old_id = e.receiver_id
      where e.group_id = prev.id
    on conflict do nothing;
  end if;

  return jsonb_build_object('code', g.code, 'admin_token', g.admin_token);
end $$;

create or replace function public.group_info(p_code text)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions as $$
begin
  return public._group_json(public._group(p_code));
end $$;

drop function if exists public.join_group(text, text, text);
create or replace function public.join_group(p_code text, p_name text, p_pin text,
                                             p_receiver uuid default null)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare
  g public.groups;
  new_id uuid;
  warn text;
begin
  g := public._group(p_code);
  if g.status <> 'open' then
    raise exception 'El grupo ya está cerrado; ya no se puede entrar';
  end if;
  perform public._check_pin(p_pin);
  if trim(coalesce(p_name, '')) = '' then raise exception 'Escribe tu nombre'; end if;
  if exists (select 1 from public.participants
             where group_id = g.id and lower(name) = lower(trim(p_name))) then
    raise exception 'Ya hay alguien con ese nombre en el grupo';
  end if;
  insert into public.participants (group_id, name, pin_hash)
  values (g.id, trim(p_name), crypt(p_pin, gen_salt('bf', 8)))
  returning id into new_id;
  if g.mode = 'manual' and p_receiver is not null then
    warn := public._set_receiver(g.id, new_id, p_receiver);
  end if;
  return jsonb_build_object('participant_id', new_id, 'warning', warn);
end $$;

-- Modo manual: el participante indica (o cambia) a quién le tocó regalar.
create or replace function public.set_my_receiver(p_code text, p_pid uuid, p_pin text, p_receiver uuid)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare
  g public.groups;
  p public.participants;
  err text;
begin
  p := public._auth(p_code, p_pid, p_pin);
  if p.id is null then return jsonb_build_object('error', 'PIN incorrecto'); end if;
  g := public._group(p_code);
  if g.mode <> 'manual' then raise exception 'En este grupo el sorteo lo hace la app'; end if;
  if g.status <> 'open' then
    raise exception 'El organizador ya ha cerrado el grupo; pídele que lo reabra para cambiarlo';
  end if;
  err := public._set_receiver(g.id, p.id, p_receiver);
  if err is not null then raise exception '%', err; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.participant_view(p_code text, p_pid uuid, p_pin text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare
  g public.groups;
  p public.participants;
  t public.participants;
  target jsonb := null;
  reveal jsonb := null;
  redraw jsonb := null;
begin
  p := public._auth(p_code, p_pid, p_pin);
  if p.id is null then return jsonb_build_object('error', 'PIN incorrecto'); end if;
  g := public._group(p_code);

  if g.status in ('drawn', 'revealed') or g.mode = 'manual' then
    select r.* into t from public.assignments a
      join public.participants r on r.id = a.receiver_id
     where a.giver_id = p.id;
    if found then
      target := jsonb_build_object('id', t.id, 'name', t.name, 'wishlist', t.wishlist);
    end if;
  end if;

  if g.status = 'revealed' then
    select jsonb_agg(jsonb_build_object('giver', pg.name, 'receiver', pr.name, 'bought', pg.bought)
                     order by pg.created_at)
      into reveal
      from public.assignments a
      join public.participants pg on pg.id = a.giver_id
      join public.participants pr on pr.id = a.receiver_id
     where a.group_id = g.id;
  end if;

  if g.status = 'redraw' then
    select jsonb_build_object('approved', count(*) filter (where redraw_ok), 'total', count(*))
      into redraw from public.participants where group_id = g.id;
  end if;

  return jsonb_build_object(
    'group', public._group_json(g),
    'me', jsonb_build_object('id', p.id, 'name', p.name, 'wishlist', p.wishlist,
                             'viewed', p.viewed, 'bought', p.bought, 'redraw_ok', p.redraw_ok),
    'target', target,
    'reveal', reveal,
    'redraw', redraw
  );
end $$;

create or replace function public.mark_viewed(p_code text, p_pid uuid, p_pin text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare p public.participants;
begin
  p := public._auth(p_code, p_pid, p_pin);
  if p.id is null then return jsonb_build_object('error', 'PIN incorrecto'); end if;
  update public.participants set viewed = true where id = p.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.update_wishlist(p_code text, p_pid uuid, p_pin text, p_items jsonb)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare p public.participants;
begin
  p := public._auth(p_code, p_pid, p_pin);
  if p.id is null then return jsonb_build_object('error', 'PIN incorrecto'); end if;
  update public.participants set wishlist = public._clean_wishlist(p_items) where id = p.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.set_bought(p_code text, p_pid uuid, p_pin text, p_bought boolean)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare p public.participants;
begin
  p := public._auth(p_code, p_pid, p_pin);
  if p.id is null then return jsonb_build_object('error', 'PIN incorrecto'); end if;
  update public.participants set bought = coalesce(p_bought, false) where id = p.id;
  return jsonb_build_object('ok', true);
end $$;

-- Chat anónimo. Cada participante tiene dos conversaciones:
--   'target' → con la persona a la que regala (él/ella es anónimo)
--   'santa'  → con quien le regala a él/ella (el otro es anónimo)
create or replace function public.get_messages(p_code text, p_pid uuid, p_pin text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare
  p public.participants;
  to_target jsonb;
  from_santa jsonb;
begin
  p := public._auth(p_code, p_pid, p_pin);
  if p.id is null then return jsonb_build_object('error', 'PIN incorrecto'); end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'mine', m.from_giver,
                    'body', m.body, 'created_at', m.created_at) order by m.id), '[]'::jsonb)
    into to_target
    from public.messages m
    join public.assignments a on a.giver_id = m.giver_id and a.receiver_id = m.receiver_id
   where m.giver_id = p.id;

  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'mine', not m.from_giver,
                    'body', m.body, 'created_at', m.created_at) order by m.id), '[]'::jsonb)
    into from_santa
    from public.messages m
    join public.assignments a on a.giver_id = m.giver_id and a.receiver_id = m.receiver_id
   where m.receiver_id = p.id;

  return jsonb_build_object('target', to_target, 'santa', from_santa);
end $$;

create or replace function public.send_message(p_code text, p_pid uuid, p_pin text,
                                               p_thread text, p_body text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare
  p public.participants;
  a public.assignments;
  recent int;
begin
  p := public._auth(p_code, p_pid, p_pin);
  if p.id is null then return jsonb_build_object('error', 'PIN incorrecto'); end if;
  if trim(coalesce(p_body, '')) = '' then raise exception 'El mensaje está vacío'; end if;

  if p_thread = 'target' then
    select * into a from public.assignments where giver_id = p.id;
  elsif p_thread = 'santa' then
    select * into a from public.assignments where receiver_id = p.id;
  else
    raise exception 'Conversación no válida';
  end if;
  if not found then raise exception 'Todavía no se ha hecho el sorteo'; end if;

  select count(*) into recent from public.messages
   where group_id = a.group_id
     and ((p_thread = 'target' and giver_id = p.id and from_giver)
       or (p_thread = 'santa' and receiver_id = p.id and not from_giver))
     and created_at > now() - interval '1 minute';
  if recent >= 20 then raise exception 'Vas muy rápido, espera un momento'; end if;

  insert into public.messages (group_id, giver_id, receiver_id, from_giver, body)
  values (a.group_id, a.giver_id, a.receiver_id, p_thread = 'target', left(trim(p_body), 1000));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.approve_redraw(p_code text, p_pid uuid, p_pin text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare
  p public.participants;
  g public.groups;
begin
  p := public._auth(p_code, p_pid, p_pin);
  if p.id is null then return jsonb_build_object('error', 'PIN incorrecto'); end if;
  g := public._group(p_code);
  if g.status <> 'redraw' then raise exception 'No hay ningún re-sorteo pendiente'; end if;

  update public.participants set redraw_ok = true where id = p.id;

  if not exists (select 1 from public.participants where group_id = g.id and not redraw_ok) then
    if public._do_draw(g.id) then
      update public.groups set status = 'drawn' where id = g.id;
      return jsonb_build_object('ok', true, 'redrawn', true);
    end if;
    return jsonb_build_object('ok', true, 'redrawn', false,
      'warning', 'Todos aceptaron, pero las exclusiones hacen imposible el sorteo. El organizador debe quitar alguna.');
  end if;
  return jsonb_build_object('ok', true, 'redrawn', false);
end $$;

-- --------------------------- Organizador ------------------------------

create or replace function public.admin_view(p_code text, p_token text)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  return jsonb_build_object(
    'group', public._group_json(g) || jsonb_build_object('has_previous', g.previous_group_id is not null),
    'participants', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', id, 'name', name, 'viewed', viewed, 'bought', bought,
               'redraw_ok', redraw_ok, 'locked', failed_attempts >= 10,
               'has_target', exists (select 1 from public.assignments a where a.giver_id = participants.id),
               'wishlist_count', jsonb_array_length(wishlist)) order by created_at), '[]'::jsonb)
      from public.participants where group_id = g.id),
    'exclusions', (
      select coalesce(jsonb_agg(jsonb_build_object('giver_id', giver_id, 'receiver_id', receiver_id)), '[]'::jsonb)
      from public.exclusions where group_id = g.id)
  );
end $$;

create or replace function public.admin_update_group(p_code text, p_token text, p_name text,
  p_budget numeric, p_event_date date, p_location text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  update public.groups
     set name = trim(p_name), budget = p_budget, event_date = p_event_date,
         location = nullif(trim(coalesce(p_location, '')), '')
   where id = g.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_add_exclusion(p_code text, p_token text,
  p_giver uuid, p_receiver uuid, p_both boolean default true)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  if g.status <> 'open' and g.status <> 'redraw' then
    raise exception 'Las exclusiones solo se pueden cambiar antes del sorteo';
  end if;
  if p_giver = p_receiver then raise exception 'Elige dos personas distintas'; end if;
  if (select count(*) from public.participants where group_id = g.id and id in (p_giver, p_receiver)) <> 2 then
    raise exception 'Participantes no válidos';
  end if;
  insert into public.exclusions values (g.id, p_giver, p_receiver) on conflict do nothing;
  if p_both then
    insert into public.exclusions values (g.id, p_receiver, p_giver) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_remove_exclusion(p_code text, p_token text,
  p_giver uuid, p_receiver uuid)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  if g.status <> 'open' and g.status <> 'redraw' then
    raise exception 'Las exclusiones solo se pueden cambiar antes del sorteo';
  end if;
  delete from public.exclusions
   where group_id = g.id and giver_id = p_giver and receiver_id = p_receiver;
  return jsonb_build_object('ok', true);
end $$;

-- Si alguien se va después del sorteo, el grupo pasa a 're-sorteo
-- pendiente' y todos los demás tienen que aceptar.
create or replace function public.admin_remove_participant(p_code text, p_token text, p_pid uuid)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  if g.status = 'revealed' then raise exception 'El grupo ya está revelado'; end if;
  delete from public.participants where id = p_pid and group_id = g.id;
  if not found then raise exception 'Participante no encontrado'; end if;
  if g.mode = 'manual' then
    -- sus parejas desaparecen; el grupo se reabre para que se corrija a mano
    update public.groups set status = 'open' where id = g.id;
  elsif g.status in ('drawn', 'redraw') then
    delete from public.assignments where group_id = g.id;
    delete from public.messages    where group_id = g.id;
    update public.participants set redraw_ok = false where group_id = g.id;
    update public.groups set status = 'redraw' where id = g.id;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_reset_pin(p_code text, p_token text, p_pid uuid, p_pin text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  perform public._check_pin(p_pin);
  update public.participants
     set pin_hash = crypt(p_pin, gen_salt('bf', 8)), failed_attempts = 0
   where id = p_pid and group_id = g.id;
  if not found then raise exception 'Participante no encontrado'; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_draw(p_code text, p_token text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  if g.mode = 'manual' then
    raise exception 'Este grupo ya tiene el sorteo hecho; cada participante indica su amigo invisible';
  end if;
  if g.status = 'redraw' then
    if exists (select 1 from public.participants where group_id = g.id and not redraw_ok) then
      raise exception 'Todavía no han aceptado todos el re-sorteo';
    end if;
  elsif g.status <> 'open' then
    raise exception 'El sorteo ya se ha hecho';
  end if;
  if not public._do_draw(g.id) then
    raise exception 'Con estas exclusiones no hay ningún sorteo posible. Quita alguna e inténtalo de nuevo';
  end if;
  update public.groups set status = 'drawn' where id = g.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_set_mode(p_code text, p_token text, p_mode text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  if p_mode not in ('draw', 'manual') then raise exception 'Modo de grupo no válido'; end if;
  if g.status <> 'open' then
    raise exception 'Solo se puede cambiar el modo antes de cerrar el sorteo';
  end if;
  if g.mode = p_mode then return jsonb_build_object('ok', true); end if;
  delete from public.assignments where group_id = g.id;
  delete from public.messages    where group_id = g.id;
  update public.groups set mode = p_mode where id = g.id;
  return jsonb_build_object('ok', true);
end $$;

-- Modo manual: cuando todos han indicado a quién regalan, se cierra el grupo.
create or replace function public.admin_close_manual(p_code text, p_token text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare
  g public.groups;
  n int;
  pending int;
begin
  g := public._admin(p_code, p_token);
  if g.mode <> 'manual' then raise exception 'Este grupo usa el sorteo de la app'; end if;
  if g.status <> 'open' then raise exception 'El grupo ya está cerrado'; end if;
  select count(*) into n from public.participants where group_id = g.id;
  if n < 3 then raise exception 'Hacen falta al menos 3 participantes'; end if;
  select count(*) into pending from public.participants p
   where p.group_id = g.id and not exists (select 1 from public.assignments a where a.giver_id = p.id);
  if pending > 0 then
    raise exception 'Faltan % persona(s) por indicar a quién regalan', pending;
  end if;
  update public.groups set status = 'drawn' where id = g.id;
  return jsonb_build_object('ok', true);
end $$;

-- Modo manual: reabrir para corregir algo.
create or replace function public.admin_reopen(p_code text, p_token text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  if g.mode <> 'manual' then raise exception 'Solo se pueden reabrir grupos con el sorteo ya hecho fuera de la app'; end if;
  if g.status <> 'drawn' then raise exception 'El grupo no está cerrado'; end if;
  update public.groups set status = 'open' where id = g.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_reveal(p_code text, p_token text)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare g public.groups;
begin
  g := public._admin(p_code, p_token);
  if g.status <> 'drawn' then raise exception 'Solo se puede revelar un sorteo ya hecho'; end if;
  update public.groups set status = 'revealed' where id = g.id;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
--  Permisos: solo las funciones públicas son invocables por el cliente
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.create_group(text, numeric, date, text, text, text, text),
  public.group_info(text),
  public.join_group(text, text, text, uuid),
  public.set_my_receiver(text, uuid, text, uuid),
  public.participant_view(text, uuid, text),
  public.mark_viewed(text, uuid, text),
  public.update_wishlist(text, uuid, text, jsonb),
  public.set_bought(text, uuid, text, boolean),
  public.get_messages(text, uuid, text),
  public.send_message(text, uuid, text, text, text),
  public.approve_redraw(text, uuid, text),
  public.admin_view(text, text),
  public.admin_update_group(text, text, text, numeric, date, text),
  public.admin_add_exclusion(text, text, uuid, uuid, boolean),
  public.admin_remove_exclusion(text, text, uuid, uuid),
  public.admin_remove_participant(text, text, uuid),
  public.admin_reset_pin(text, text, uuid, text),
  public.admin_draw(text, text),
  public.admin_reveal(text, text),
  public.admin_set_mode(text, text, text),
  public.admin_close_manual(text, text),
  public.admin_reopen(text, text)
to anon, authenticated;
