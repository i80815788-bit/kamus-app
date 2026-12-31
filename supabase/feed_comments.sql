-- Kâmûs: Akış Gönderileri Altı Yorumlar ve Hype Sıralaması
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (tarayıcı çevirisini kapatın).
-- Gereksinim: supabase/contributions.sql ve supabase/feed.sql daha önce çalıştırılmış olmalı.

-- 1. feed_posts tablosuna comment_count sütunu ekle (mevcut gönderiler korunur)
alter table public.feed_posts
  add column if not exists comment_count integer not null default 0 check (comment_count >= 0);

-- 2. Akış gönderi yorumları tablosu (Türkçe/Arapça, en fazla 1000 karakter)
create table if not exists public.feed_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 1000),
  hype_count integer not null default 0 check (hype_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_feed_comments_post_rank
  on public.feed_comments (post_id, hype_count desc, created_at desc);

alter table public.feed_comments enable row level security;

drop policy if exists "feed_comments_select_public" on public.feed_comments;
drop policy if exists "feed_comments_delete_policy" on public.feed_comments;

-- Okuma: gizlenmemiş gönderilerin yorumları herkese açık (misafirler okuyabilir)
create policy "feed_comments_select_public"
  on public.feed_comments
  for select
  using (
    exists (
      select 1 from public.feed_posts fp
      where fp.id = feed_comments.post_id
        and fp.is_hidden = false
    )
  );

-- Silme: yazar, admin veya (admin yorumu hariç) yetkili
create policy "feed_comments_delete_policy"
  on public.feed_comments
  for delete
  using (
    author_id = auth.uid()
    or public.is_admin(auth.uid())
    or (
      public.is_authority(auth.uid())
      and not exists (
        select 1 from public.profiles p
        where p.id = feed_comments.author_id
          and p.role = 'admin'
      )
    )
  );

-- Yorum sayısını feed_posts üzerinde otomatik güncelleyen tetikleyici
create or replace function public.sync_feed_post_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.feed_posts
    set comment_count = comment_count + 1
    where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.feed_posts
    set comment_count = greatest(0, comment_count - 1)
    where id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_feed_post_comment_count on public.feed_comments;
create trigger trg_sync_feed_post_comment_count
  after insert or delete on public.feed_comments
  for each row
  execute function public.sync_feed_post_comment_count();

-- 3. Akış yorum Hype tablosu
create table if not exists public.feed_comment_hypes (
  comment_id uuid not null references public.feed_comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index if not exists idx_feed_comment_hypes_user
  on public.feed_comment_hypes (user_id, created_at desc);

alter table public.feed_comment_hypes enable row level security;

drop policy if exists "feed_comment_hypes_select_own" on public.feed_comment_hypes;
create policy "feed_comment_hypes_select_own"
  on public.feed_comment_hypes
  for select
  using (auth.uid() is not null and user_id = auth.uid());

create or replace function public.sync_feed_comment_hype_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.feed_comments
    set hype_count = hype_count + 1
    where id = new.comment_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.feed_comments
    set hype_count = greatest(0, hype_count - 1)
    where id = old.comment_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_feed_comment_hype_count on public.feed_comment_hypes;
create trigger trg_sync_feed_comment_hype_count
  after insert or delete on public.feed_comment_hypes
  for each row
  execute function public.sync_feed_comment_hype_count();

-- 4. Akış yorum şikâyet tablosu
create table if not exists public.feed_comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.feed_comments(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  unique (comment_id, reporter_id)
);

alter table public.feed_comment_reports enable row level security;

drop policy if exists "feed_comment_reports_insert_own" on public.feed_comment_reports;
drop policy if exists "feed_comment_reports_select_policy" on public.feed_comment_reports;

create policy "feed_comment_reports_insert_own"
  on public.feed_comment_reports
  for insert
  with check (auth.uid() is not null and reporter_id = auth.uid());

create policy "feed_comment_reports_select_policy"
  on public.feed_comment_reports
  for select
  using (
    reporter_id = auth.uid()
    or public.is_authority(auth.uid())
    or public.is_admin(auth.uid())
  );

-- 5. Güvenli yorum ekleme RPC (Google girişi şart, 1..1000 kr, link kısıtı + 10 sn bekleme)
create or replace function public.create_feed_comment(
  p_post_id uuid,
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
  v_row public.feed_comments%rowtype;
  v_prof record;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not exists(
    select 1 from public.feed_posts
    where id = p_post_id and is_hidden = false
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
  from public.feed_comments
  where author_id = v_uid;

  if v_last_at is not null and extract(epoch from (now() - v_last_at)) < 10 then
    v_retry := greatest(1, ceil(10 - extract(epoch from (now() - v_last_at)))::integer);
    return jsonb_build_object('ok', false, 'error', 'cooldown', 'retry_after_sec', v_retry);
  end if;

  insert into public.feed_comments (post_id, author_id, body)
  values (p_post_id, v_uid, v_body)
  returning * into v_row;

  select display_name, role, badge into v_prof
  from public.profiles
  where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'comment', jsonb_build_object(
      'id', v_row.id,
      'post_id', v_row.post_id,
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

-- 6. Yorum Hype aç/kapat RPC
create or replace function public.toggle_feed_comment_hype(p_comment_id uuid)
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

  if not exists(select 1 from public.feed_comments where id = p_comment_id) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if exists(
    select 1 from public.feed_comment_hypes
    where comment_id = p_comment_id and user_id = v_uid
  ) then
    delete from public.feed_comment_hypes
    where comment_id = p_comment_id and user_id = v_uid;
    v_hyped := false;
  else
    insert into public.feed_comment_hypes (comment_id, user_id)
    values (p_comment_id, v_uid);
    v_hyped := true;
  end if;

  select hype_count into v_count
  from public.feed_comments
  where id = p_comment_id;

  return jsonb_build_object(
    'ok', true,
    'comment_id', p_comment_id,
    'hyped', v_hyped,
    'hype_count', coalesce(v_count, 0)
  );
end;
$$;

-- 7. Açık erişim izinleri
grant usage on schema public to anon, authenticated;

grant select on public.feed_comments to anon, authenticated;
grant delete on public.feed_comments to authenticated;
grant select on public.feed_comment_hypes to authenticated;
grant select, insert on public.feed_comment_reports to authenticated;

grant execute on function public.create_feed_comment(uuid, text) to authenticated;
grant execute on function public.toggle_feed_comment_hype(uuid) to authenticated;

-- 8. Canlı güncelleme (Realtime) yayınını aç
do $$
begin
  alter publication supabase_realtime add table public.feed_comments;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
