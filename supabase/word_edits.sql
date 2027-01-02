-- Kâmûs: Aşama 3 — Detay Kartı Tashih Önerileri, +1 Yetkili Onayı ve Değişiklik İzi
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (tarayıcı çevirisini kapatın).
-- Gereksinim: supabase/contributions.sql ve supabase/feed.sql daha önce çalıştırılmış olmalı
--             (public.profiles, public.is_authority(uuid), public.is_admin(uuid)).
-- Mevcut sözlük kayıtları, gönderiler ve yorumlar korunur; hiçbir anlam kalıcı olarak silinmez.

-- 1. Onaylanmış canlı sözlük yamaları (herkese açık okuma, istemci çevrimdışı önbelleğe alır)
create table if not exists public.word_overrides (
  word_id text primary key check (char_length(word_id) between 1 and 120),
  patch jsonb not null default '{}'::jsonb check (jsonb_typeof(patch) = 'object'),
  last_proposal_id uuid,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.word_overrides enable row level security;

drop policy if exists "word_overrides_select_public" on public.word_overrides;
create policy "word_overrides_select_public"
  on public.word_overrides
  for select
  using (true);

revoke insert, update, delete on public.word_overrides from anon, authenticated;

-- 2. Tashih önerileri (Akış'a düşer, +1 yetkili onayı bekler; kurucu/admin kendi önerisini onaylayabilir)
create table if not exists public.word_edit_proposals (
  id uuid primary key default gen_random_uuid(),
  word_id text not null check (char_length(word_id) between 1 and 120),
  word_arabic_snapshot text not null default '' check (char_length(word_arabic_snapshot) <= 200),
  proposed_by uuid not null references public.profiles(id) on delete cascade,
  proposed_by_name text not null default 'Yetkili' check (char_length(proposed_by_name) <= 120),
  changes jsonb not null check (jsonb_typeof(changes) = 'object'),
  patch jsonb not null check (jsonb_typeof(patch) = 'object'),
  prev_patch jsonb,
  note text check (note is null or char_length(note) <= 400),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'reverted')),
  approved_by uuid references public.profiles(id) on delete set null,
  approved_by_name text check (approved_by_name is null or char_length(approved_by_name) <= 120),
  resolved_at timestamptz,
  reverted_by uuid references public.profiles(id) on delete set null,
  reverted_by_name text check (reverted_by_name is null or char_length(reverted_by_name) <= 120),
  reverted_at timestamptz,
  hype_count integer not null default 0 check (hype_count >= 0),
  comment_count integer not null default 0 check (comment_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_word_edit_proposals_created
  on public.word_edit_proposals (created_at desc);

create index if not exists idx_word_edit_proposals_word
  on public.word_edit_proposals (word_id, created_at desc);

create index if not exists idx_word_edit_proposals_status
  on public.word_edit_proposals (status, created_at desc);

alter table public.word_edit_proposals enable row level security;

-- Akışta herkes (misafir dahil) tashih önerilerini görebilir.
-- Detay kartındaki değişiklik izi ikonu ve geçmiş listesi arayüzde yalnızca yetkililere gösterilir.
drop policy if exists "word_edit_proposals_select_public" on public.word_edit_proposals;
create policy "word_edit_proposals_select_public"
  on public.word_edit_proposals
  for select
  using (true);

revoke insert, update, delete on public.word_edit_proposals from anon, authenticated;

-- 3. Tashih önerisi Hype tablosu
create table if not exists public.word_edit_hypes (
  proposal_id uuid not null references public.word_edit_proposals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (proposal_id, user_id)
);

create index if not exists idx_word_edit_hypes_user
  on public.word_edit_hypes (user_id, created_at desc);

alter table public.word_edit_hypes enable row level security;

drop policy if exists "word_edit_hypes_select_own" on public.word_edit_hypes;
create policy "word_edit_hypes_select_own"
  on public.word_edit_hypes
  for select
  using (auth.uid() is not null and user_id = auth.uid());

revoke insert, update, delete on public.word_edit_hypes from anon, authenticated;

create or replace function public.sync_word_edit_hype_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pid uuid;
begin
  v_pid := coalesce(new.proposal_id, old.proposal_id);
  update public.word_edit_proposals
  set hype_count = (
    select count(*)::integer from public.word_edit_hypes where proposal_id = v_pid
  )
  where id = v_pid;
  return null;
end;
$$;

drop trigger if exists trg_sync_word_edit_hype_count on public.word_edit_hypes;
create trigger trg_sync_word_edit_hype_count
  after insert or delete on public.word_edit_hypes
  for each row
  execute function public.sync_word_edit_hype_count();

-- 4. Tashih önerisi yorumları
create table if not exists public.word_edit_comments (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.word_edit_proposals(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  hype_count integer not null default 0 check (hype_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_word_edit_comments_proposal
  on public.word_edit_comments (proposal_id, hype_count desc, created_at desc);

alter table public.word_edit_comments enable row level security;

drop policy if exists "word_edit_comments_select_public" on public.word_edit_comments;
create policy "word_edit_comments_select_public"
  on public.word_edit_comments
  for select
  using (true);

revoke insert, update, delete on public.word_edit_comments from anon, authenticated;

create or replace function public.sync_word_edit_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pid uuid;
begin
  v_pid := coalesce(new.proposal_id, old.proposal_id);
  update public.word_edit_proposals
  set comment_count = (
    select count(*)::integer from public.word_edit_comments where proposal_id = v_pid
  )
  where id = v_pid;
  return null;
end;
$$;

drop trigger if exists trg_sync_word_edit_comment_count on public.word_edit_comments;
create trigger trg_sync_word_edit_comment_count
  after insert or delete on public.word_edit_comments
  for each row
  execute function public.sync_word_edit_comment_count();

-- 5. Yorum Hype tablosu
create table if not exists public.word_edit_comment_hypes (
  comment_id uuid not null references public.word_edit_comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index if not exists idx_word_edit_comment_hypes_user
  on public.word_edit_comment_hypes (user_id, created_at desc);

alter table public.word_edit_comment_hypes enable row level security;

drop policy if exists "word_edit_comment_hypes_select_own" on public.word_edit_comment_hypes;
create policy "word_edit_comment_hypes_select_own"
  on public.word_edit_comment_hypes
  for select
  using (auth.uid() is not null and user_id = auth.uid());

revoke insert, update, delete on public.word_edit_comment_hypes from anon, authenticated;

create or replace function public.sync_word_edit_comment_hype_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cid uuid;
begin
  v_cid := coalesce(new.comment_id, old.comment_id);
  update public.word_edit_comments
  set hype_count = (
    select count(*)::integer from public.word_edit_comment_hypes where comment_id = v_cid
  )
  where id = v_cid;
  return null;
end;
$$;

drop trigger if exists trg_sync_word_edit_comment_hype_count on public.word_edit_comment_hypes;
create trigger trg_sync_word_edit_comment_hype_count
  after insert or delete on public.word_edit_comment_hypes
  for each row
  execute function public.sync_word_edit_comment_hype_count();

-- 6. RPC: Tashih önerisi gönder (yalnızca yetkili / kurucu)
create or replace function public.submit_word_edit_proposal(
  p_word_id text,
  p_word_arabic_snapshot text,
  p_changes jsonb,
  p_patch jsonb,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_word_id text := trim(coalesce(p_word_id, ''));
  v_arabic text := left(trim(coalesce(p_word_arabic_snapshot, '')), 200);
  v_note text := nullif(left(trim(coalesce(p_note, '')), 400), '');
  v_patch jsonb := coalesce(p_patch, '{}'::jsonb);
  v_changes jsonb := coalesce(p_changes, '{}'::jsonb);
  v_name text;
  v_allowed_keys text[] := array['arabic', 'translit', 'pos', 'subType', 'root', 'bab', 'verbForms', 'plurals', 'meanings', 'prepositions', 'examples'];
  v_clean_patch jsonb := '{}'::jsonb;
  v_k text;
  v_pending_count integer;
  v_row public.word_edit_proposals%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not public.is_authority(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'not_authority');
  end if;

  if v_word_id = '' or char_length(v_word_id) > 120 then
    return jsonb_build_object('ok', false, 'error', 'invalid_word_id');
  end if;

  if jsonb_typeof(v_changes) <> 'object' or (select count(*) from jsonb_object_keys(v_changes)) = 0 then
    return jsonb_build_object('ok', false, 'error', 'empty_changes');
  end if;

  if jsonb_typeof(v_patch) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'invalid_patch');
  end if;

  -- Sadece izin verilen alanları al
  for v_k in select jsonb_object_keys(v_patch) loop
    if v_k = any(v_allowed_keys) then
      v_clean_patch := v_clean_patch || jsonb_build_object(v_k, v_patch -> v_k);
    end if;
  end loop;

  if (select count(*) from jsonb_object_keys(v_clean_patch)) = 0 then
    return jsonb_build_object('ok', false, 'error', 'empty_patch');
  end if;

  -- Sunucu tarafı tutarlılık: Fiil dışı türlere bâb/çekim/harf-i cer yazılmasını engelle
  if (v_clean_patch ? 'pos') and coalesce(v_clean_patch ->> 'pos', '') <> '' and (v_clean_patch ->> 'pos') <> 'Fiil' then
    v_clean_patch := v_clean_patch || jsonb_build_object('bab', null, 'verbForms', null, 'prepositions', null);
  elsif (v_clean_patch ? 'pos') and (v_clean_patch ->> 'pos') = 'Fiil' then
    v_clean_patch := v_clean_patch || jsonb_build_object('plurals', null);
  end if;

  select count(*)::integer into v_pending_count
  from public.word_edit_proposals
  where word_id = v_word_id and status = 'pending';

  select coalesce(nullif(trim(display_name), ''), 'Yetkili')
    into v_name
  from public.profiles
  where id = v_uid;

  insert into public.word_edit_proposals (
    word_id,
    word_arabic_snapshot,
    proposed_by,
    proposed_by_name,
    changes,
    patch,
    note,
    status
  )
  values (
    v_word_id,
    v_arabic,
    v_uid,
    coalesce(v_name, 'Yetkili'),
    v_changes,
    v_clean_patch,
    v_note,
    'pending'
  )
  returning * into v_row;

  return jsonb_build_object(
    'ok', true,
    'has_pending_conflict', (v_pending_count > 0),
    'proposal', to_jsonb(v_row)
  );
end;
$$;

-- 7. RPC: Tashih önerisini onayla (+1 bağımsız yetkili veya kurucu/admin)
create or replace function public.approve_word_edit_proposal(
  p_proposal_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean;
  v_row public.word_edit_proposals%rowtype;
  v_prev_patch jsonb;
  v_next_patch jsonb;
  v_approver_name text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not public.is_authority(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'not_authority');
  end if;

  v_is_admin := public.is_admin(v_uid);

  select * into v_row
  from public.word_edit_proposals
  where id = p_proposal_id
  for update;

  if v_row.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if v_row.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error', 'already_resolved');
  end if;

  -- Normal yetkili kendi önerisini onaylayamaz; yalnızca kurucu/admin kendi gönderisini onaylayabilir
  if v_row.proposed_by = v_uid and not v_is_admin then
    return jsonb_build_object('ok', false, 'error', 'self_approve_forbidden');
  end if;

  select patch into v_prev_patch
  from public.word_overrides
  where word_id = v_row.word_id
  for update;

  v_next_patch := coalesce(v_prev_patch, '{}'::jsonb) || v_row.patch;

  -- Tutarlılık: Son hâlde Fiil dışı ise bab/verbForms temiz tutulsun
  if (v_next_patch ? 'pos') and coalesce(v_next_patch ->> 'pos', '') <> '' and (v_next_patch ->> 'pos') <> 'Fiil' then
    v_next_patch := v_next_patch || jsonb_build_object('bab', null, 'verbForms', null);
  end if;

  insert into public.word_overrides (word_id, patch, last_proposal_id, updated_by, updated_at)
  values (v_row.word_id, v_next_patch, v_row.id, v_uid, now())
  on conflict (word_id) do update
    set patch = excluded.patch,
        last_proposal_id = excluded.last_proposal_id,
        updated_by = excluded.updated_by,
        updated_at = now();

  select coalesce(nullif(trim(display_name), ''), 'Yetkili')
    into v_approver_name
  from public.profiles
  where id = v_uid;

  update public.word_edit_proposals
  set status = 'approved',
      prev_patch = v_prev_patch,
      approved_by = v_uid,
      approved_by_name = coalesce(v_approver_name, 'Yetkili'),
      resolved_at = now()
  where id = p_proposal_id
  returning * into v_row;

  return jsonb_build_object(
    'ok', true,
    'proposal', to_jsonb(v_row),
    'override', jsonb_build_object(
      'word_id', v_row.word_id,
      'patch', v_next_patch,
      'last_proposal_id', v_row.id,
      'updated_by', v_uid,
      'updated_at', now()
    )
  );
end;
$$;

-- 8. RPC: Tashih önerisini reddet (+1 bağımsız yetkili veya kurucu/admin)
create or replace function public.reject_word_edit_proposal(
  p_proposal_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean;
  v_row public.word_edit_proposals%rowtype;
  v_name text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not public.is_authority(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'not_authority');
  end if;

  v_is_admin := public.is_admin(v_uid);

  select * into v_row
  from public.word_edit_proposals
  where id = p_proposal_id
  for update;

  if v_row.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if v_row.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error', 'already_resolved');
  end if;

  if v_row.proposed_by = v_uid and not v_is_admin then
    return jsonb_build_object('ok', false, 'error', 'self_reject_forbidden');
  end if;

  select coalesce(nullif(trim(display_name), ''), 'Yetkili')
    into v_name
  from public.profiles
  where id = v_uid;

  update public.word_edit_proposals
  set status = 'rejected',
      approved_by = v_uid,
      approved_by_name = coalesce(v_name, 'Yetkili'),
      resolved_at = now()
  where id = p_proposal_id
  returning * into v_row;

  return jsonb_build_object('ok', true, 'proposal', to_jsonb(v_row));
end;
$$;

-- 9. RPC: Uygulanan tashihi geri al (yalnızca kurucu/admin)
create or replace function public.revert_word_edit_proposal(
  p_proposal_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.word_edit_proposals%rowtype;
  v_name text;
  v_new_patch jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not public.is_admin(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'admin_only');
  end if;

  select * into v_row
  from public.word_edit_proposals
  where id = p_proposal_id
  for update;

  if v_row.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if v_row.status <> 'approved' then
    return jsonb_build_object('ok', false, 'error', 'not_approved');
  end if;

  select coalesce(nullif(trim(display_name), ''), 'Kurucu')
    into v_name
  from public.profiles
  where id = v_uid;

  if v_row.prev_patch is null then
    delete from public.word_overrides where word_id = v_row.word_id;
    v_new_patch := null;
  else
    insert into public.word_overrides (word_id, patch, last_proposal_id, updated_by, updated_at)
    values (v_row.word_id, v_row.prev_patch, null, v_uid, now())
    on conflict (word_id) do update
      set patch = excluded.patch,
          last_proposal_id = excluded.last_proposal_id,
          updated_by = excluded.updated_by,
          updated_at = now();
    v_new_patch := v_row.prev_patch;
  end if;

  update public.word_edit_proposals
  set status = 'reverted',
      reverted_by = v_uid,
      reverted_by_name = coalesce(v_name, 'Kurucu'),
      reverted_at = now()
  where id = p_proposal_id
  returning * into v_row;

  return jsonb_build_object(
    'ok', true,
    'proposal', to_jsonb(v_row),
    'word_id', v_row.word_id,
    'restored_patch', v_new_patch
  );
end;
$$;

-- 10. RPC: Hype toggle (tashih önerisi)
create or replace function public.toggle_word_edit_hype(
  p_proposal_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_exists boolean;
  v_count integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not exists (select 1 from public.word_edit_proposals where id = p_proposal_id) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select exists(
    select 1 from public.word_edit_hypes
    where proposal_id = p_proposal_id and user_id = v_uid
  ) into v_exists;

  if v_exists then
    delete from public.word_edit_hypes
    where proposal_id = p_proposal_id and user_id = v_uid;
  else
    insert into public.word_edit_hypes (proposal_id, user_id)
    values (p_proposal_id, v_uid)
    on conflict do nothing;
  end if;

  select hype_count into v_count
  from public.word_edit_proposals
  where id = p_proposal_id;

  return jsonb_build_object('ok', true, 'hyped', not v_exists, 'hype_count', coalesce(v_count, 0));
end;
$$;

-- 11. RPC: Yorum ekle / sil / yorum hype
create or replace function public.add_word_edit_comment(
  p_proposal_id uuid,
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
  v_last_at timestamptz;
  v_retry integer;
  v_is_auth boolean;
  v_row public.word_edit_comments%rowtype;
  v_prof record;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not exists (select 1 from public.word_edit_proposals where id = p_proposal_id) then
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
  from public.word_edit_comments
  where author_id = v_uid;

  if v_last_at is not null and extract(epoch from (now() - v_last_at)) < 10 then
    v_retry := greatest(1, ceil(10 - extract(epoch from (now() - v_last_at)))::integer);
    return jsonb_build_object('ok', false, 'error', 'cooldown', 'retry_after_sec', v_retry);
  end if;

  insert into public.word_edit_comments (proposal_id, author_id, body)
  values (p_proposal_id, v_uid, v_body)
  returning * into v_row;

  select display_name, role, badge into v_prof
  from public.profiles
  where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'comment', jsonb_build_object(
      'id', v_row.id,
      'proposal_id', v_row.proposal_id,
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

create or replace function public.delete_word_edit_comment(
  p_comment_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.word_edit_comments%rowtype;
  v_author_role text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_row
  from public.word_edit_comments
  where id = p_comment_id;

  if v_row.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select role into v_author_role
  from public.profiles
  where id = v_row.author_id;

  if v_row.author_id <> v_uid
     and not public.is_admin(v_uid)
     and not (public.is_authority(v_uid) and coalesce(v_author_role, 'member') <> 'admin') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  delete from public.word_edit_comments where id = p_comment_id;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.toggle_word_edit_comment_hype(
  p_comment_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_exists boolean;
  v_count integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not exists (select 1 from public.word_edit_comments where id = p_comment_id) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select exists(
    select 1 from public.word_edit_comment_hypes
    where comment_id = p_comment_id and user_id = v_uid
  ) into v_exists;

  if v_exists then
    delete from public.word_edit_comment_hypes
    where comment_id = p_comment_id and user_id = v_uid;
  else
    insert into public.word_edit_comment_hypes (comment_id, user_id)
    values (p_comment_id, v_uid)
    on conflict do nothing;
  end if;

  select hype_count into v_count
  from public.word_edit_comments
  where id = p_comment_id;

  return jsonb_build_object('ok', true, 'hyped', not v_exists, 'hype_count', coalesce(v_count, 0));
end;
$$;

-- Fonksiyon çalıştırma izinleri
revoke all on function public.submit_word_edit_proposal(text, text, jsonb, jsonb, text) from public;
grant execute on function public.submit_word_edit_proposal(text, text, jsonb, jsonb, text) to authenticated;

revoke all on function public.approve_word_edit_proposal(uuid) from public;
grant execute on function public.approve_word_edit_proposal(uuid) to authenticated;

revoke all on function public.reject_word_edit_proposal(uuid) from public;
grant execute on function public.reject_word_edit_proposal(uuid) to authenticated;

revoke all on function public.revert_word_edit_proposal(uuid) from public;
grant execute on function public.revert_word_edit_proposal(uuid) to authenticated;

revoke all on function public.toggle_word_edit_hype(uuid) from public;
grant execute on function public.toggle_word_edit_hype(uuid) to authenticated;

revoke all on function public.add_word_edit_comment(uuid, text) from public;
grant execute on function public.add_word_edit_comment(uuid, text) to authenticated;

revoke all on function public.delete_word_edit_comment(uuid) from public;
grant execute on function public.delete_word_edit_comment(uuid) to authenticated;

revoke all on function public.toggle_word_edit_comment_hype(uuid) from public;
grant execute on function public.toggle_word_edit_comment_hype(uuid) to authenticated;

-- 12. Realtime yayınına ekle (tekrar çalıştırmaya dayanıklı)
do $$
begin
  begin
    alter publication supabase_realtime add table public.word_overrides;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.word_edit_proposals;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.word_edit_comments;
  exception when duplicate_object then null;
  end;
end;
$$;

-- 13. Açık okuma izinleri (yazma/silme yalnızca SECURITY DEFINER RPC'lerle yapılır)
grant select on public.word_overrides to anon, authenticated;
grant select on public.word_edit_proposals to anon, authenticated;
grant select on public.word_edit_comments to anon, authenticated;
grant select on public.word_edit_hypes to authenticated;
grant select on public.word_edit_comment_hypes to authenticated;

notify pgrst, 'reload schema';

