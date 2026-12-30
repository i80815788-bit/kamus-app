-- Kâmûs: Topluluk Akışı (Sadece Metin, Günlük Sınırsız + 10 sn Bekleme, Link Kısıtı, Hype, Şikâyet ve Engelleme)
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (çalıştırmadan önce tarayıcı çevirisini kapatın).
-- Gereksinim: supabase/contributions.sql (public.is_authority ve public.is_admin) daha önce çalıştırılmış olmalı.

-- 1. Akış gönderileri tablosu (fotoğraf/video yok, en fazla 2000 karakter)
create table if not exists public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 2000),
  hype_count integer not null default 0 check (hype_count >= 0),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_feed_posts_created
  on public.feed_posts (created_at desc);

create index if not exists idx_feed_posts_author_created
  on public.feed_posts (author_id, created_at desc);

alter table public.feed_posts enable row level security;

drop policy if exists "feed_posts_select_policy" on public.feed_posts;
drop policy if exists "feed_posts_delete_policy" on public.feed_posts;

-- Okuma kuralı: gizlenmemiş gönderiler herkese açık (misafirler de okuyabilir)
create policy "feed_posts_select_policy"
  on public.feed_posts
  for select
  using (is_hidden = false or author_id = auth.uid() or public.is_admin(auth.uid()));

-- Silme kuralı:
--  1) Yazar kendi gönderisini silebilir
--  2) Yönetici (admin) tüm gönderileri silebilir
--  3) Yetkili, yönetici dışındaki gönderileri silebilir
create policy "feed_posts_delete_policy"
  on public.feed_posts
  for delete
  using (
    author_id = auth.uid()
    or public.is_admin(auth.uid())
    or (
      public.is_authority(auth.uid())
      and not exists (
        select 1 from public.profiles p
        where p.id = feed_posts.author_id
          and p.role = 'admin'
      )
    )
  );

-- Not: feed_posts tablosuna doğrudan INSERT izni verilmez.
-- Tüm paylaşımlar create_feed_post() RPC üzerinden geçer; böylece 400 karakter,
-- 10 saniye bekleme (günlük sınırsız) ve yetkisiz link kısıtı sunucuda garanti edilir.

-- 2. Akış Hype tablosu (her kullanıcı bir gönderiye 1 kez Hype atabilir)
create table if not exists public.feed_hypes (
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists idx_feed_hypes_user
  on public.feed_hypes (user_id, created_at desc);

alter table public.feed_hypes enable row level security;

drop policy if exists "feed_hypes_select_own" on public.feed_hypes;
create policy "feed_hypes_select_own"
  on public.feed_hypes
  for select
  using (auth.uid() is not null and user_id = auth.uid());

-- Hype sayısını feed_posts üzerinde otomatik güncelleyen tetikleyici
create or replace function public.sync_feed_post_hype_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.feed_posts
    set hype_count = hype_count + 1
    where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.feed_posts
    set hype_count = greatest(0, hype_count - 1)
    where id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_feed_post_hype_count on public.feed_hypes;
create trigger trg_sync_feed_post_hype_count
  after insert or delete on public.feed_hypes
  for each row
  execute function public.sync_feed_post_hype_count();

-- 3. Şikâyet tablosu (Play Store / topluluk moderasyonu)
create table if not exists public.feed_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);

create index if not exists idx_feed_reports_created
  on public.feed_reports (created_at desc);

alter table public.feed_reports enable row level security;

drop policy if exists "feed_reports_insert_own" on public.feed_reports;
drop policy if exists "feed_reports_select_policy" on public.feed_reports;

create policy "feed_reports_insert_own"
  on public.feed_reports
  for insert
  with check (auth.uid() is not null and reporter_id = auth.uid());

create policy "feed_reports_select_policy"
  on public.feed_reports
  for select
  using (
    reporter_id = auth.uid()
    or public.is_authority(auth.uid())
    or public.is_admin(auth.uid())
  );

-- 4. Kullanıcı engelleme tablosu (yalnızca kullanıcının kendi ekranını filtreler)
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.user_blocks enable row level security;

drop policy if exists "user_blocks_select_own" on public.user_blocks;
drop policy if exists "user_blocks_insert_own" on public.user_blocks;
drop policy if exists "user_blocks_delete_own" on public.user_blocks;

create policy "user_blocks_select_own"
  on public.user_blocks
  for select
  using (auth.uid() is not null and blocker_id = auth.uid());

create policy "user_blocks_insert_own"
  on public.user_blocks
  for insert
  with check (auth.uid() is not null and blocker_id = auth.uid());

create policy "user_blocks_delete_own"
  on public.user_blocks
  for delete
  using (auth.uid() is not null and blocker_id = auth.uid());

-- 5. Güvenli gönderi oluşturma RPC
--    - Google girişi şart
--    - 1..2000 karakter
--    - 400 karakteri aşan gönderilerde en az 2 temel Arapça harf şart (Yetkililer muaf)
--    - Günlük sayı limiti YOK (sınırsız)
--    - Çift tıklama / bot / spam için gönderiler arası 10 sn bekleme
--    - Dış bağlantı (link) paylaşımı yalnızca Yetkililere açık
create or replace function public.create_feed_post(p_body text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_is_auth boolean;
  v_ar_count integer;
  v_last_at timestamptz;
  v_elapsed numeric;
  v_retry integer;
  v_row public.feed_posts%rowtype;
  v_prof record;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if char_length(v_body) < 1 then
    return jsonb_build_object('ok', false, 'error', 'empty_body');
  end if;

  if char_length(v_body) > 2000 then
    return jsonb_build_object('ok', false, 'error', 'too_long');
  end if;

  v_is_auth := public.is_authority(v_uid);

  -- Uzun gönderilerde (>400 kr) konu dışı saf Türkçe metinleri engelle; Yetkililer muaf
  if not v_is_auth and char_length(v_body) > 400 then
    v_ar_count := char_length(regexp_replace(v_body, E'[^\u0621-\u064A\u0671-\u06D3]+', '', 'g'));
    if v_ar_count < 2 then
      return jsonb_build_object('ok', false, 'error', 'arabic_required_long');
    end if;
  end if;

  -- Dış link kısıtı (normal üyeler link paylaşamaz; Türkçe kısaltmalara takılmamak için sıkı kalıp)
  if not v_is_auth and v_body ~* '(https?://|www\.|t\.me/|bit\.ly/|tinyurl\.com/|[a-z0-9-]+\.(com|net|org|io|tr|me|co|edu|gov|app|link|info|xyz|dev)(/|\y))' then
    return jsonb_build_object('ok', false, 'error', 'links_authority_only');
  end if;

  -- 10 saniye bekleme (günlük paylaşım sınırsız)
  select max(created_at) into v_last_at
  from public.feed_posts
  where author_id = v_uid;

  if v_last_at is not null then
    v_elapsed := extract(epoch from (now() - v_last_at));
    if v_elapsed < 10 then
      v_retry := greatest(1, ceil(10 - v_elapsed)::integer);
      return jsonb_build_object('ok', false, 'error', 'cooldown', 'retry_after_sec', v_retry);
    end if;
  end if;

  insert into public.feed_posts (author_id, body)
  values (v_uid, v_body)
  returning * into v_row;

  select display_name, role, badge into v_prof
  from public.profiles
  where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'post', jsonb_build_object(
      'id', v_row.id,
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

-- 6. Akış Hype aç/kapat RPC
create or replace function public.toggle_feed_hype(p_post_id uuid)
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
    select 1 from public.feed_posts
    where id = p_post_id and is_hidden = false
  ) into v_exists;

  if not v_exists then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if exists(
    select 1 from public.feed_hypes
    where post_id = p_post_id and user_id = v_uid
  ) then
    delete from public.feed_hypes
    where post_id = p_post_id and user_id = v_uid;
    v_hyped := false;
  else
    insert into public.feed_hypes (post_id, user_id)
    values (p_post_id, v_uid);
    v_hyped := true;
  end if;

  select hype_count into v_count
  from public.feed_posts
  where id = p_post_id;

  return jsonb_build_object(
    'ok', true,
    'post_id', p_post_id,
    'hyped', v_hyped,
    'hype_count', coalesce(v_count, 0)
  );
end;
$$;

-- 7. Açık erişim izinleri (Supabase 2026 yeni projelerinde otomatik grant kapalıdır)
grant usage on schema public to anon, authenticated;

grant select on public.feed_posts to anon, authenticated;
grant delete on public.feed_posts to authenticated;

grant select on public.feed_hypes to authenticated;

grant select, insert on public.feed_reports to authenticated;

grant select, insert, delete on public.user_blocks to authenticated;

grant execute on function public.create_feed_post(text) to authenticated;
grant execute on function public.toggle_feed_hype(uuid) to authenticated;

-- 8. Canlı güncelleme (Realtime) yayınını aç
do $$
begin
  alter publication supabase_realtime add table public.feed_posts;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
