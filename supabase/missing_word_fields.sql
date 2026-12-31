-- Kâmûs: Akış Parça Parça Katkı Alanları (Anlam, Okunuş, Kök, Tür, Harf-i Cer, Örnek)
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (tarayıcı çevirisini kapatın).
-- Gereksinim: supabase/contributions.sql, supabase/feed.sql ve supabase/missing_words.sql daha önce çalıştırılmış olmalı.

-- 1. Kelime kartı alan katkıları tablosu
create table if not exists public.missing_word_fields (
  id uuid primary key default gen_random_uuid(),
  word_id uuid not null references public.missing_words(id) on delete cascade,
  field_key text not null check (field_key in ('meaning', 'translit', 'root', 'pos', 'prep', 'example')),
  value_text text not null check (char_length(trim(value_text)) >= 1 and char_length(value_text) <= 500),
  value_extra text check (value_extra is null or char_length(value_extra) <= 500),
  author_id uuid not null references public.profiles(id) on delete cascade,
  hype_count integer not null default 0 check (hype_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_mw_fields_word_key_rank
  on public.missing_word_fields (word_id, field_key, hype_count desc, created_at desc);

create index if not exists idx_mw_fields_author_created
  on public.missing_word_fields (author_id, created_at desc);

alter table public.missing_word_fields enable row level security;

drop policy if exists "mw_fields_select_public" on public.missing_word_fields;
drop policy if exists "mw_fields_delete_policy" on public.missing_word_fields;

create policy "mw_fields_select_public"
  on public.missing_word_fields
  for select
  using (
    exists (
      select 1 from public.missing_words mw
      where mw.id = missing_word_fields.word_id
        and mw.published_at is not null
        and mw.status in ('open', 'added')
    )
  );

create policy "mw_fields_delete_policy"
  on public.missing_word_fields
  for delete
  using (
    author_id = auth.uid()
    or public.is_admin(auth.uid())
    or (
      public.is_authority(auth.uid())
      and not exists (
        select 1 from public.profiles p
        where p.id = missing_word_fields.author_id
          and p.role = 'admin'
      )
    )
  );

-- 2. Alan katkısı Hype tablosu (en çok alev alan değer üstte & Katkı Yap'a otomatik taşınır)
create table if not exists public.missing_word_field_hypes (
  field_id uuid not null references public.missing_word_fields(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (field_id, user_id)
);

create index if not exists idx_mw_field_hypes_user
  on public.missing_word_field_hypes (user_id, created_at desc);

alter table public.missing_word_field_hypes enable row level security;

drop policy if exists "mw_field_hypes_select_own" on public.missing_word_field_hypes;
create policy "mw_field_hypes_select_own"
  on public.missing_word_field_hypes
  for select
  using (auth.uid() is not null and user_id = auth.uid());

create or replace function public.sync_mw_field_hype_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.missing_word_fields
    set hype_count = hype_count + 1
    where id = new.field_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.missing_word_fields
    set hype_count = greatest(0, hype_count - 1)
    where id = old.field_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_mw_field_hype_count on public.missing_word_field_hypes;
create trigger trg_sync_mw_field_hype_count
  after insert or delete on public.missing_word_field_hypes
  for each row
  execute function public.sync_mw_field_hype_count();

-- 3. Alan katkısı gönderme RPC'si
create or replace function public.submit_missing_word_field(
  p_word_id uuid,
  p_field_key text,
  p_value_text text,
  p_value_extra text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_key text := lower(trim(coalesce(p_field_key, '')));
  v_val text := trim(regexp_replace(coalesce(p_value_text, ''), '\s+', ' ', 'g'));
  v_extra text := nullif(trim(regexp_replace(coalesce(p_value_extra, ''), '\s+', ' ', 'g')), '');
  v_is_auth boolean;
  v_exists boolean;
  v_last_at timestamptz;
  v_row public.missing_word_fields%rowtype;
  v_profile jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if v_key not in ('meaning', 'translit', 'root', 'pos', 'prep', 'example') then
    return jsonb_build_object('ok', false, 'error', 'invalid_field');
  end if;

  select exists(
    select 1 from public.missing_words
    where id = p_word_id
      and published_at is not null
      and status in ('open', 'added')
  ) into v_exists;

  if not v_exists then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if char_length(v_val) < 1 then
    return jsonb_build_object('ok', false, 'error', 'empty');
  end if;

  if v_key = 'pos' and v_val not in ('İsim', 'Fiil', 'Harf') then
    return jsonb_build_object('ok', false, 'error', 'invalid_pos');
  end if;

  if v_key = 'meaning' and char_length(v_val) > 200 then
    return jsonb_build_object('ok', false, 'error', 'too_long');
  end if;
  if v_key = 'translit' and char_length(v_val) > 120 then
    return jsonb_build_object('ok', false, 'error', 'too_long');
  end if;
  if v_key = 'root' and char_length(v_val) > 40 then
    return jsonb_build_object('ok', false, 'error', 'too_long');
  end if;
  if v_key = 'prep' and (char_length(v_val) > 60 or coalesce(char_length(v_extra), 0) > 200) then
    return jsonb_build_object('ok', false, 'error', 'too_long');
  end if;
  if v_key = 'example' and (char_length(v_val) > 400 or coalesce(char_length(v_extra), 0) > 400) then
    return jsonb_build_object('ok', false, 'error', 'too_long');
  end if;

  v_is_auth := public.is_authority(v_uid) or public.is_admin(v_uid);
  if not v_is_auth then
    if (v_val ~* '(https?://|www\.)') or (coalesce(v_extra, '') ~* '(https?://|www\.)') then
      return jsonb_build_object('ok', false, 'error', 'links_authority_only');
    end if;
  end if;

  -- Tür (pos) için aynı kullanıcı seçimini değiştirirse yeni satır açmak yerine günceller
  if v_key = 'pos' then
    select * into v_row
    from public.missing_word_fields
    where word_id = p_word_id
      and field_key = 'pos'
      and author_id = v_uid
    limit 1;

    if v_row.id is not null then
      update public.missing_word_fields
      set value_text = v_val,
          value_extra = null,
          updated_at = now()
      where id = v_row.id
      returning * into v_row;
    end if;
  end if;

  if v_row.id is null then
    -- Spam önlemek için 3 sn bekleme
    select max(created_at) into v_last_at
    from public.missing_word_fields
    where author_id = v_uid;

    if v_last_at is not null and v_last_at > now() - interval '3 seconds' then
      return jsonb_build_object('ok', false, 'error', 'cooldown');
    end if;

    insert into public.missing_word_fields (word_id, field_key, value_text, value_extra, author_id)
    values (p_word_id, v_key, v_val, v_extra, v_uid)
    returning * into v_row;
  end if;

  -- Aktif katkı alan kelime kartını Akışta yukarı taşı
  update public.missing_words
  set bumped_at = now()
  where id = p_word_id and published_at is not null;

  select jsonb_build_object(
    'display_name', p.display_name,
    'role', p.role,
    'badge', p.badge
  ) into v_profile
  from public.profiles p
  where p.id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'item', jsonb_build_object(
      'id', v_row.id,
      'word_id', v_row.word_id,
      'field_key', v_row.field_key,
      'value_text', v_row.value_text,
      'value_extra', v_row.value_extra,
      'author_id', v_row.author_id,
      'hype_count', v_row.hype_count,
      'created_at', v_row.created_at,
      'updated_at', v_row.updated_at,
      'profiles', coalesce(v_profile, jsonb_build_object('display_name', 'Üye', 'role', 'member', 'badge', null))
    )
  );
end;
$$;

-- 4. Alan katkısı Hype aç/kapat RPC'si
create or replace function public.toggle_missing_word_field_hype(p_field_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_exists boolean;
  v_hyped boolean;
  v_count integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select exists(
    select 1 from public.missing_word_fields f
    join public.missing_words mw on mw.id = f.word_id
    where f.id = p_field_id
      and mw.published_at is not null
      and mw.status in ('open', 'added')
  ) into v_exists;

  if not v_exists then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if exists(
    select 1 from public.missing_word_field_hypes
    where field_id = p_field_id and user_id = v_uid
  ) then
    delete from public.missing_word_field_hypes
    where field_id = p_field_id and user_id = v_uid;
    v_hyped := false;
  else
    insert into public.missing_word_field_hypes (field_id, user_id)
    values (p_field_id, v_uid);
    v_hyped := true;
  end if;

  select hype_count into v_count
  from public.missing_word_fields
  where id = p_field_id;

  return jsonb_build_object('ok', true, 'hyped', v_hyped, 'hype_count', coalesce(v_count, 0));
end;
$$;

-- 5. Alan katkısı silme RPC'si
create or replace function public.delete_missing_word_field(p_field_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_author_id uuid;
  v_author_role text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select f.author_id, p.role
  into v_author_id, v_author_role
  from public.missing_word_fields f
  left join public.profiles p on p.id = f.author_id
  where f.id = p_field_id;

  if v_author_id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if not (
    v_author_id = v_uid
    or public.is_admin(v_uid)
    or (public.is_authority(v_uid) and coalesce(v_author_role, 'member') <> 'admin')
  ) then
    return jsonb_build_object('ok', false, 'error', 'unauthorized');
  end if;

  delete from public.missing_word_fields where id = p_field_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 6. Yetkiler (mutasyonlar yalnızca RPC üzerinden)
revoke all on table public.missing_word_fields from anon, authenticated;
revoke all on table public.missing_word_field_hypes from anon, authenticated;

grant select on table public.missing_word_fields to anon, authenticated;
grant select on table public.missing_word_field_hypes to authenticated;

grant execute on function public.submit_missing_word_field(uuid, text, text, text) to authenticated;
grant execute on function public.toggle_missing_word_field_hype(uuid) to authenticated;
grant execute on function public.delete_missing_word_field(uuid) to authenticated;

-- 7. Realtime (idempotent)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'missing_word_fields'
    ) then
      alter publication supabase_realtime add table public.missing_word_fields;
    end if;
  end if;
end;
$$;
