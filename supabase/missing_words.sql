-- Kâmûs: "Bulamadım" Butonu, Anonim Aranan Kelimeler (Gizli Eşik: 2),
-- Sürekli Öne Çıkma (bumped_at), Kart Hype ve Hype Sıralı Yorumlar
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (tarayıcı çevirisini kapatın).
-- Gereksinim: supabase/contributions.sql ve supabase/feed.sql daha önce çalıştırılmış olmalı.

-- 1. Anonim aranan kelimeler tablosu
--    Önemli: search_count ve kimlik bilgileri halka açık GRANT edilmez.
create table if not exists public.missing_words (
  id uuid primary key default gen_random_uuid(),
  normalized_query text not null unique,
  display_query text not null check (char_length(trim(display_query)) >= 2 and char_length(display_query) <= 60),
  search_count integer not null default 0 check (search_count >= 0),
  hype_count integer not null default 0 check (hype_count >= 0),
  comment_count integer not null default 0 check (comment_count >= 0),
  status text not null default 'open' check (status in ('open', 'added', 'closed')),
  linked_word_id text,
  published_at timestamptz,
  bumped_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_missing_words_feed
  on public.missing_words (status, bumped_at desc)
  where published_at is not null;

alter table public.missing_words enable row level security;

drop policy if exists "missing_words_select_public" on public.missing_words;
create policy "missing_words_select_public"
  on public.missing_words
  for select
  using (
    published_at is not null
    and status in ('open', 'added')
  );

-- 2. Gizli cihaz tekilleştirme tablosu (doğrudan erişime tamamen kapalı)
create table if not exists public.missing_word_hits (
  word_id uuid not null references public.missing_words(id) on delete cascade,
  device_key text not null check (char_length(device_key) >= 12 and char_length(device_key) <= 80),
  created_at timestamptz not null default now(),
  primary key (word_id, device_key)
);

create index if not exists idx_missing_word_hits_device_created
  on public.missing_word_hits (device_key, created_at desc);

alter table public.missing_word_hits enable row level security;

-- 3. Aranan kelime kartı Hype tablosu
create table if not exists public.missing_word_hypes (
  word_id uuid not null references public.missing_words(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (word_id, user_id)
);

create index if not exists idx_missing_word_hypes_user
  on public.missing_word_hypes (user_id, created_at desc);

alter table public.missing_word_hypes enable row level security;

drop policy if exists "missing_word_hypes_select_own" on public.missing_word_hypes;
create policy "missing_word_hypes_select_own"
  on public.missing_word_hypes
  for select
  using (auth.uid() is not null and user_id = auth.uid());

-- Hype verildiğinde hype_count artar VE kart yeniden Akışın üstüne taşınır (bumped_at)
create or replace function public.sync_missing_word_hype_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.missing_words
    set hype_count = hype_count + 1,
        bumped_at = case when published_at is not null then now() else bumped_at end
    where id = new.word_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.missing_words
    set hype_count = greatest(0, hype_count - 1)
    where id = old.word_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_missing_word_hype_count on public.missing_word_hypes;
create trigger trg_sync_missing_word_hype_count
  after insert or delete on public.missing_word_hypes
  for each row
  execute function public.sync_missing_word_hype_count();

-- 4. Aranan kelime kart altı yorumlar (Türkçe/Arapça, misafirler okuyabilir, girişli yazabilir)
create table if not exists public.missing_word_comments (
  id uuid primary key default gen_random_uuid(),
  word_id uuid not null references public.missing_words(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 1000),
  hype_count integer not null default 0 check (hype_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_missing_word_comments_word_rank
  on public.missing_word_comments (word_id, hype_count desc, created_at desc);

alter table public.missing_word_comments enable row level security;

drop policy if exists "missing_word_comments_select_public" on public.missing_word_comments;
drop policy if exists "missing_word_comments_delete_policy" on public.missing_word_comments;

create policy "missing_word_comments_select_public"
  on public.missing_word_comments
  for select
  using (
    exists (
      select 1 from public.missing_words mw
      where mw.id = missing_word_comments.word_id
        and mw.published_at is not null
        and mw.status in ('open', 'added')
    )
  );

create policy "missing_word_comments_delete_policy"
  on public.missing_word_comments
  for delete
  using (
    author_id = auth.uid()
    or public.is_admin(auth.uid())
    or (
      public.is_authority(auth.uid())
      and not exists (
        select 1 from public.profiles p
        where p.id = missing_word_comments.author_id
          and p.role = 'admin'
      )
    )
  );

create or replace function public.sync_missing_word_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.missing_words
    set comment_count = comment_count + 1
    where id = new.word_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.missing_words
    set comment_count = greatest(0, comment_count - 1)
    where id = old.word_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_missing_word_comment_count on public.missing_word_comments;
create trigger trg_sync_missing_word_comment_count
  after insert or delete on public.missing_word_comments
  for each row
  execute function public.sync_missing_word_comment_count();

-- 5. Yorum Hype tablosu (en çok Hype alan yorumlar üstte görünür)
create table if not exists public.missing_word_comment_hypes (
  comment_id uuid not null references public.missing_word_comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index if not exists idx_mw_comment_hypes_user
  on public.missing_word_comment_hypes (user_id, created_at desc);

alter table public.missing_word_comment_hypes enable row level security;

drop policy if exists "mw_comment_hypes_select_own" on public.missing_word_comment_hypes;
create policy "mw_comment_hypes_select_own"
  on public.missing_word_comment_hypes
  for select
  using (auth.uid() is not null and user_id = auth.uid());

create or replace function public.sync_mw_comment_hype_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.missing_word_comments
    set hype_count = hype_count + 1
    where id = new.comment_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.missing_word_comments
    set hype_count = greatest(0, hype_count - 1)
    where id = old.comment_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_mw_comment_hype_count on public.missing_word_comment_hypes;
create trigger trg_sync_mw_comment_hype_count
  after insert or delete on public.missing_word_comment_hypes
  for each row
  execute function public.sync_mw_comment_hype_count();

-- 6. Yorum şikâyet tablosu
create table if not exists public.missing_word_comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.missing_word_comments(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  unique (comment_id, reporter_id)
);

alter table public.missing_word_comment_reports enable row level security;

drop policy if exists "mw_comment_reports_insert_own" on public.missing_word_comment_reports;
drop policy if exists "mw_comment_reports_select_policy" on public.missing_word_comment_reports;

create policy "mw_comment_reports_insert_own"
  on public.missing_word_comment_reports
  for insert
  with check (auth.uid() is not null and reporter_id = auth.uid());

create policy "mw_comment_reports_select_policy"
  on public.missing_word_comment_reports
  for select
  using (
    reporter_id = auth.uid()
    or public.is_authority(auth.uid())
    or public.is_admin(auth.uid())
  );

-- 7. Sessiz "Bulamadım" kayıt RPC'si (misafir dahil herkes çağırabilir)
--    Her zaman sade {"ok": true} döndürür; eşik, sayaç veya yayın bilgisi sızdırılmaz.
--    Gizli eşik: 2 farklı cihaz. Eşik aşıldıktan sonra gelen her yeni cihaz da kartı yeniden üste taşır.
create or replace function public.report_missing_word(
  p_query text,
  p_device_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_threshold constant integer := 2;
  v_raw text := trim(regexp_replace(coalesce(p_query, ''), '\s+', ' ', 'g'));
  v_dev text := trim(coalesce(p_device_key, ''));
  v_norm text;
  v_word_count integer;
  v_ar_letters integer;
  v_tr_letters integer;
  v_last_hit timestamptz;
  v_hour_hits integer;
  v_word_id uuid;
  v_inserted integer := 0;
  v_new_count integer;
  v_profanity_re text := '(^|\s)(amk|aq|oç|oc|orospu|piç|pic|sikerim|siktir|sikim|yarrak|yarak|göt|gotveren|ibne|puşt|pust|kahpe|pezevenk|kaltak|şerefsiz|serefsiz|حمار|كلب|عاهر|شرموط|قحب|منيوك|لعن|كس ام|كسأم|زب)(\s|$)';
begin
  -- Cihaz anahtarı ve ham uzunluk kontrolleri (sessizce çık)
  if char_length(v_dev) < 12 or char_length(v_dev) > 80 then
    return jsonb_build_object('ok', true);
  end if;

  if char_length(v_raw) < 2 or char_length(v_raw) > 60 then
    return jsonb_build_object('ok', true);
  end if;

  -- Yalnızca Arapça harf/hareke/tatvil, Türkçe/Latin harfler ve boşluk kabul edilir
  -- (link, @, sayı, telefon, noktalama ve semboller elenir)
  if v_raw ~ E'[^a-zA-ZçÇğĞıİöÖşŞüÜâÂêÊîÎôÛ\u0621-\u064A\u064B-\u065F\u0670-\u06D3\u0640\\s]' then
    return jsonb_build_object('ok', true);
  end if;

  -- En fazla 4 kelime
  v_word_count := array_length(regexp_split_to_array(v_raw, '\s+'), 1);
  if v_word_count is null or v_word_count > 4 then
    return jsonb_build_object('ok', true);
  end if;

  -- Temel harf sayısı kontrolü (harekesiz/noktalamasız)
  v_ar_letters := char_length(regexp_replace(v_raw, E'[^\u0621-\u064A\u0671-\u06D3]+', '', 'g'));
  v_tr_letters := char_length(regexp_replace(v_raw, '[^a-zA-ZçÇğĞıİöÖşŞüÜâÂêÊîÎôÛ]+', '', 'g'));
  if v_ar_letters > 0 and v_ar_letters < 2 then
    return jsonb_build_object('ok', true);
  end if;
  if v_ar_letters = 0 and v_tr_letters < 3 then
    return jsonb_build_object('ok', true);
  end if;

  -- Normalizasyon (hareke/tatvil temizle, Arapça harf birleştirme, küçük harf)
  v_norm := regexp_replace(v_raw, E'[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]', '', 'g');
  v_norm := translate(v_norm, 'أإآٱىةؤئ', 'اااايهوي');
  v_norm := lower(trim(regexp_replace(v_norm, '\s+', ' ', 'g')));

  if char_length(v_norm) < 2 then
    return jsonb_build_object('ok', true);
  end if;

  -- Basit küfür / argo kara listesi
  if v_norm ~* v_profanity_re then
    return jsonb_build_object('ok', true);
  end if;

  -- Cihaz başına hız sınırı (en fazla 3 sn'de 1, saatte 30)
  select max(created_at), count(*)
  into v_last_hit, v_hour_hits
  from public.missing_word_hits
  where device_key = v_dev
    and created_at > now() - interval '1 hour';

  if v_last_hit is not null and v_last_hit > now() - interval '3 seconds' then
    return jsonb_build_object('ok', true);
  end if;
  if coalesce(v_hour_hits, 0) >= 30 then
    return jsonb_build_object('ok', true);
  end if;

  -- Kelime satırını bul veya oluştur
  insert into public.missing_words (normalized_query, display_query)
  values (v_norm, v_raw)
  on conflict (normalized_query) do nothing;

  select id into v_word_id
  from public.missing_words
  where normalized_query = v_norm;

  if v_word_id is null then
    return jsonb_build_object('ok', true);
  end if;

  -- Aynı cihaz aynı kelimeyi 2 kez şişiremez
  insert into public.missing_word_hits (word_id, device_key)
  values (v_word_id, v_dev)
  on conflict (word_id, device_key) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted > 0 then
    update public.missing_words
    set search_count = search_count + 1,
        published_at = case
          when published_at is null and search_count + 1 >= v_threshold and status <> 'closed' then now()
          else published_at
        end,
        bumped_at = case
          when search_count + 1 >= v_threshold and status <> 'closed' then now()
          else bumped_at
        end
    where id = v_word_id
    returning search_count into v_new_count;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

-- 8. Aranan kelime kartı Hype aç/kapat RPC
create or replace function public.toggle_missing_word_hype(p_word_id uuid)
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
  v_bumped timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select exists(
    select 1 from public.missing_words
    where id = p_word_id and published_at is not null and status in ('open', 'added')
  ) into v_exists;

  if not v_exists then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if exists(
    select 1 from public.missing_word_hypes
    where word_id = p_word_id and user_id = v_uid
  ) then
    delete from public.missing_word_hypes
    where word_id = p_word_id and user_id = v_uid;
    v_hyped := false;
  else
    insert into public.missing_word_hypes (word_id, user_id)
    values (p_word_id, v_uid);
    v_hyped := true;
  end if;

  select hype_count, bumped_at
  into v_count, v_bumped
  from public.missing_words
  where id = p_word_id;

  return jsonb_build_object(
    'ok', true,
    'word_id', p_word_id,
    'hyped', v_hyped,
    'hype_count', coalesce(v_count, 0),
    'bumped_at', v_bumped
  );
end;
$$;

-- 9. Kart altı yorum ekleme RPC (Türkçe/Arapça, link kısıtı + 10 sn bekleme)
create or replace function public.create_missing_word_comment(
  p_word_id uuid,
  p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_is_auth boolean;
  v_last_at timestamptz;
  v_retry integer;
  v_row public.missing_word_comments%rowtype;
  v_prof record;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not exists(
    select 1 from public.missing_words
    where id = p_word_id and published_at is not null and status in ('open', 'added')
  ) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if char_length(v_body) < 1 then
    return jsonb_build_object('ok', false, 'error', 'empty_body');
  end if;

  if char_length(v_body) > 1000 then
    return jsonb_build_object('ok', false, 'error', 'too_long');
  end if;

  v_is_auth := public.is_authority(v_uid);
  if not v_is_auth and v_body ~* '(https?://|www\.|t\.me/|bit\.ly/|tinyurl\.com/|[a-z0-9-]+\.(com|net|org|io|tr|me|co|edu|gov|app|link|info|xyz|dev)(/|\y))' then
    return jsonb_build_object('ok', false, 'error', 'links_authority_only');
  end if;

  select max(created_at) into v_last_at
  from public.missing_word_comments
  where author_id = v_uid;

  if v_last_at is not null and extract(epoch from (now() - v_last_at)) < 10 then
    v_retry := greatest(1, ceil(10 - extract(epoch from (now() - v_last_at)))::integer);
    return jsonb_build_object('ok', false, 'error', 'cooldown', 'retry_after_sec', v_retry);
  end if;

  insert into public.missing_word_comments (word_id, author_id, body)
  values (p_word_id, v_uid, v_body)
  returning * into v_row;

  select display_name, role, badge into v_prof
  from public.profiles
  where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'comment', jsonb_build_object(
      'id', v_row.id,
      'word_id', v_row.word_id,
      'author_id', v_row.author_id,
      'body', v_row.body,
      'hype_count', v_row.hype_count,
      'created_at', v_row.created_at,
      'display_name', coalesce(v_prof.display_name, 'Üye'),
      'role', coalesce(v_prof.role, 'member'),
      'badge', v_prof.badge
    )
  );
end;
$$;

-- 10. Yorum Hype aç/kapat RPC
create or replace function public.toggle_missing_word_comment_hype(p_comment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hyped boolean;
  v_count integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not exists(select 1 from public.missing_word_comments where id = p_comment_id) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if exists(
    select 1 from public.missing_word_comment_hypes
    where comment_id = p_comment_id and user_id = v_uid
  ) then
    delete from public.missing_word_comment_hypes
    where comment_id = p_comment_id and user_id = v_uid;
    v_hyped := false;
  else
    insert into public.missing_word_comment_hypes (comment_id, user_id)
    values (p_comment_id, v_uid);
    v_hyped := true;
  end if;

  select hype_count into v_count
  from public.missing_word_comments
  where id = p_comment_id;

  return jsonb_build_object(
    'ok', true,
    'comment_id', p_comment_id,
    'hyped', v_hyped,
    'hype_count', coalesce(v_count, 0)
  );
end;
$$;

-- 11. Yetkili / Yönetici için kapatma ve sözlüğe bağlama RPC'leri
create or replace function public.close_missing_word(p_word_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_authority(auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'unauthorized');
  end if;
  update public.missing_words set status = 'closed' where id = p_word_id;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.link_missing_word(p_word_id uuid, p_linked_word_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_authority(auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'unauthorized');
  end if;
  update public.missing_words
  set status = 'added',
      linked_word_id = nullif(trim(coalesce(p_linked_word_id, '')), '')
  where id = p_word_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 12. Açık erişim izinleri (search_count sütunu ASLA halka açılmaz!)
grant usage on schema public to anon, authenticated;

revoke all on public.missing_words from anon, authenticated;
grant select (id, display_query, normalized_query, status, linked_word_id, hype_count, comment_count, published_at, bumped_at, created_at)
  on public.missing_words to anon, authenticated;

revoke all on public.missing_word_hits from anon, authenticated;

grant select on public.missing_word_hypes to authenticated;
grant select on public.missing_word_comments to anon, authenticated;
grant delete on public.missing_word_comments to authenticated;
grant select on public.missing_word_comment_hypes to authenticated;
grant select, insert on public.missing_word_comment_reports to authenticated;

grant execute on function public.report_missing_word(text, text) to anon, authenticated;
grant execute on function public.toggle_missing_word_hype(uuid) to authenticated;
grant execute on function public.create_missing_word_comment(uuid, text) to authenticated;
grant execute on function public.toggle_missing_word_comment_hype(uuid) to authenticated;
grant execute on function public.close_missing_word(uuid) to authenticated;
grant execute on function public.link_missing_word(uuid, text) to authenticated;

-- 13. Canlı güncelleme (Realtime) yayınını aç
do $$
begin
  alter publication supabase_realtime add table public.missing_words;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;

do $$
begin
  alter publication supabase_realtime add table public.missing_word_comments;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
