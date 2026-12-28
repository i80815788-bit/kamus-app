-- Kâmûs: Onaylı Katkılar Sistemi, Profil Gizlilik Ayarı ve Yetkili Onay Kuyruğu
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (çalıştırmadan önce tarayıcı çevirisini kapatın).

-- 1. Profil tablosuna "katkılarımı ziyaretçiler görsün" gizlilik ayarı ekle (varsayılan: false / gizli)
alter table public.profiles
  add column if not exists show_contributions_public boolean not null default false;

-- 2. Yetkili kontrol yardımcısı (expert, moderator veya admin)
create or replace function public.is_authority(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = uid and role in ('expert', 'moderator', 'admin')
  );
$$;

-- 3. Katkılar tablosu (yeni kelime, anlam, örnek cümle, harf-i cer)
-- Onaylanmamış ('pending') veya reddedilen ('rejected') katkılar arama/detay sayfasına DÜŞMEZ.
create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('new_word', 'meaning', 'example', 'preposition')),
  word_id text,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_contributions_author_created
  on public.contributions (author_id, created_at desc);

create index if not exists idx_contributions_status_created
  on public.contributions (status, created_at desc);

create index if not exists idx_contributions_word_id
  on public.contributions (word_id);

alter table public.contributions enable row level security;

-- Eski politikalar varsa temizle (idempotent)
drop policy if exists "contributions_select_policy" on public.contributions;
drop policy if exists "contributions_insert_policy" on public.contributions;
drop policy if exists "contributions_delete_policy" on public.contributions;

-- Okuma kuralı:
--  1) Onaylanan katkılar herkese açık (arama & detay sayfaları yalnızca bunları birleştirir)
--  2) Kullanıcı kendi katkılarını (pending/approved/rejected) daima görür
--  3) Yetkililer onay kuyruğu için tüm katkıları görür
--  4) Ziyaretçiler, yalnızca sahibi gizlilik ayarını açtıysa profildeki katkıları görür
create policy "contributions_select_policy"
  on public.contributions
  for select
  using (
    status = 'approved'
    or author_id = auth.uid()
    or public.is_authority(auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = contributions.author_id
        and p.show_contributions_public = true
    )
  );

-- Ekleme kuralı: giriş yapmış kullanıcı yalnızca kendi adına 'pending' olarak ekleyebilir
create policy "contributions_insert_policy"
  on public.contributions
  for insert
  with check (
    auth.uid() is not null
    and author_id = auth.uid()
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

-- Silme kuralı: kullanıcı kendi onay bekleyen/reddedilen katkısını silebilir, admin her zaman silebilir
create policy "contributions_delete_policy"
  on public.contributions
  for delete
  using (
    (author_id = auth.uid() and status in ('pending', 'rejected'))
    or public.is_admin(auth.uid())
  );

-- 4. Kullanıcının kendi profilindeki katkı görünürlük ayarını güncelleme RPC
create or replace function public.set_contributions_visibility(p_visible boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_val boolean := coalesce(p_visible, false);
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  update public.profiles
  set show_contributions_public = v_val
  where id = v_uid;

  return jsonb_build_object('ok', true, 'show_contributions_public', v_val);
end;
$$;

-- 5. Yetkili tarafından katkıyı onaylama veya reddetme RPC
create or replace function public.review_contribution(
  p_id uuid,
  p_decision text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.contributions%rowtype;
  v_decision text := lower(trim(coalesce(p_decision, '')));
  v_note text := nullif(left(trim(coalesce(p_note, '')), 240), '');
  v_word_id text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if not public.is_authority(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'unauthorized');
  end if;

  if v_decision not in ('approved', 'rejected') then
    return jsonb_build_object('ok', false, 'error', 'invalid_decision');
  end if;

  select * into v_row from public.contributions where id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  -- Yönetici dışındaki yetkililer kendi önerisini onaylayamaz
  if v_decision = 'approved' and v_row.author_id = v_uid and not public.is_admin(v_uid) then
    return jsonb_build_object('ok', false, 'error', 'self_review');
  end if;

  v_word_id := case
    when v_row.kind = 'new_word' and v_decision = 'approved' then
      coalesce(nullif(v_row.word_id, ''), 'wc_' || replace(v_row.id::text, '-', ''))
    else
      v_row.word_id
  end;

  update public.contributions
  set status = v_decision,
      word_id = v_word_id,
      reviewed_by = v_uid,
      review_note = v_note,
      reviewed_at = now()
  where id = p_id;

  return jsonb_build_object(
    'ok', true,
    'id', p_id,
    'status', v_decision,
    'word_id', v_word_id
  );
end;
$$;

-- 6. Herkese açık ziyaretçi profili RPC (e-posta adresi asla döndürülmez)
create or replace function public.get_public_profile(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_viewer uuid := auth.uid();
  v_prof record;
  v_can_see boolean;
  v_contribs jsonb := '[]'::jsonb;
begin
  select id, display_name, role, badge, show_contributions_public
  into v_prof
  from public.profiles
  where id = p_user_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  v_can_see := (v_viewer is not null and v_viewer = p_user_id)
    or coalesce(v_prof.show_contributions_public, false) = true;

  if v_can_see then
    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_contribs
    from (
      select
        c.id,
        c.author_id,
        c.kind,
        c.word_id,
        c.payload,
        c.status,
        c.review_note,
        c.reviewed_at,
        c.created_at
      from public.contributions c
      where c.author_id = p_user_id
      order by c.created_at desc
      limit 100
    ) t;
  end if;

  return jsonb_build_object(
    'ok', true,
    'profile', jsonb_build_object(
      'id', v_prof.id,
      'display_name', v_prof.display_name,
      'role', v_prof.role,
      'badge', v_prof.badge,
      'show_contributions_public', coalesce(v_prof.show_contributions_public, false)
    ),
    'can_view_contributions', v_can_see,
    'contributions', v_contribs
  );
end;
$$;

-- 7. Açık erişim izinleri (Supabase 2026 yeni projelerinde otomatik grant kapalıdır)
grant usage on schema public to anon, authenticated;
grant select on public.contributions to anon, authenticated;
grant insert on public.contributions to authenticated;
grant delete on public.contributions to authenticated;

grant execute on function public.is_authority(uuid) to anon, authenticated;
grant execute on function public.set_contributions_visibility(boolean) to authenticated;
grant execute on function public.review_contribution(uuid, text, text) to authenticated;
grant execute on function public.get_public_profile(uuid) to anon, authenticated;

-- 8. Canlı güncelleme (Realtime) yayınını aç
do $$
begin
  alter publication supabase_realtime add table public.contributions;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
