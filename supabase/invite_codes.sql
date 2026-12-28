-- Kâmûs: Tek Kullanımlık Uzman Davet Kodu Altyapısı (Varsayılan süre: 15 dk)
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (çalıştırmadan önce tarayıcı çevirisini kapatın).

-- 1. Güvenli rol koruma tetikleyicisini güncelle
-- Yalnızca SECURITY DEFINER içindeki kontrollü bayrak ('kamus.allow_role_update' = 'true') ile rol/rozet güncellenebilir.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('kamus.allow_role_update', true) = 'true' then
    return new;
  end if;
  if auth.role() = 'authenticated' then
    new.role := old.role;
    new.badge := old.badge;
  end if;
  return new;
end;
$$;

-- 2. Admin kontrol yardımcısı
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = uid and role = 'admin'
  );
$$;

-- 3. Tek kullanımlık davet kodları tablosu (dışarıdan doğrudan erişim tamamen kapalı)
create table if not exists public.invite_codes (
  code text primary key,
  role text not null default 'expert' check (role in ('expert', 'moderator')),
  badge text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '15 minutes'),
  used_by uuid references public.profiles(id) on delete set null,
  used_at timestamptz
);

create index if not exists idx_invite_codes_created_at
  on public.invite_codes (created_at desc);

alter table public.invite_codes enable row level security;
-- Not: anon/authenticated rollerine hiçbir SELECT/INSERT/UPDATE/DELETE izni verilmez.
-- Tüm işlemler yalnızca aşağıdaki güvenli RPC fonksiyonları üzerinden yapılır.

-- 4. Kaba kuvvet denemelerine karşı basit hız sınırı tablosu
create table if not exists public.invite_code_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  attempted_at timestamptz not null default now()
);

create index if not exists idx_invite_attempts_user_time
  on public.invite_code_attempts (user_id, attempted_at desc);

alter table public.invite_code_attempts enable row level security;

-- 5. Okunaklı rastgele kod üretici (karışan 0/O/1/I harfleri yok)
create or replace function public._gen_kamus_invite_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  part1 text := '';
  part2 text := '';
  i int;
begin
  for i in 1..4 loop
    part1 := part1 || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    part2 := part2 || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return 'KMS-' || part1 || '-' || part2;
end;
$$;

-- 6. Admin tarafından yeni tek kullanımlık kod üretme (varsayılan: 15 dk)
create or replace function public.create_invite_code(
  p_badge text default null,
  p_role text default 'expert',
  p_ttl_minutes int default 15
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role text := coalesce(nullif(trim(p_role), ''), 'expert');
  v_badge text := nullif(left(trim(coalesce(p_badge, '')), 60), '');
  v_ttl int := greatest(1, least(coalesce(p_ttl_minutes, 15), 10080));
  v_code text;
  v_expires timestamptz;
  v_tries int := 0;
begin
  if v_uid is null or not public.is_admin(v_uid) then
    raise exception 'unauthorized';
  end if;

  if v_role not in ('expert', 'moderator') then
    v_role := 'expert';
  end if;

  loop
    v_tries := v_tries + 1;
    v_code := public._gen_kamus_invite_code();
    exit when not exists (select 1 from public.invite_codes where code = v_code) or v_tries >= 10;
  end loop;

  v_expires := now() + make_interval(mins => v_ttl);

  insert into public.invite_codes (code, role, badge, created_by, expires_at)
  values (v_code, v_role, v_badge, v_uid, v_expires);

  return jsonb_build_object(
    'code', v_code,
    'role', v_role,
    'badge', v_badge,
    'expires_at', v_expires
  );
end;
$$;

-- 7. Admin için son üretilen 10 kodu listeleme
create or replace function public.list_recent_invite_codes()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null or not public.is_admin(v_uid) then
    raise exception 'unauthorized';
  end if;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_result
  from (
    select
      c.code,
      c.role,
      c.badge,
      c.created_at,
      c.expires_at,
      c.used_at,
      p.display_name as used_by_name
    from public.invite_codes c
    left join public.profiles p on p.id = c.used_by
    order by c.created_at desc
    limit 10
  ) t;

  return v_result;
end;
$$;

-- 8. Kullanıcı tarafından tek kullanımlık kod kullanma (atomik + hız sınırlı)
create or replace function public.redeem_invite_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_code, '')));
  v_recent_fails int;
  v_row public.invite_codes%rowtype;
  v_cur_role text;
  v_new_role text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if length(v_code) < 5 then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  -- Son 15 dakikada 8 veya daha fazla hatalı deneme varsa geçici engel
  select count(*) into v_recent_fails
  from public.invite_code_attempts
  where user_id = v_uid
    and attempted_at > now() - interval '15 minutes';

  if v_recent_fails >= 8 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;

  -- Atomik olarak kodu yakala (iki kişi aynı anda kullansa bile yalnız biri alır)
  update public.invite_codes
  set used_by = v_uid,
      used_at = now()
  where code = v_code
    and used_at is null
    and expires_at > now()
  returning * into v_row;

  if not found then
    insert into public.invite_code_attempts (user_id) values (v_uid);
    if exists (select 1 from public.invite_codes where code = v_code and used_at is not null) then
      return jsonb_build_object('ok', false, 'error', 'already_used');
    elsif exists (select 1 from public.invite_codes where code = v_code and expires_at <= now()) then
      return jsonb_build_object('ok', false, 'error', 'expired');
    else
      return jsonb_build_object('ok', false, 'error', 'invalid');
    end if;
  end if;

  -- Kullanıcının mevcut rolünü düşürme (ör. admin ise admin kalsın)
  select role into v_cur_role from public.profiles where id = v_uid;
  v_new_role := case
    when v_cur_role = 'admin' then 'admin'
    when v_cur_role = 'moderator' then 'moderator'
    else v_row.role
  end;

  perform set_config('kamus.allow_role_update', 'true', true);
  update public.profiles
  set role = v_new_role,
      badge = coalesce(v_row.badge, badge)
  where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'role', v_new_role,
    'badge', v_row.badge
  );
end;
$$;

-- 9. Açık RPC çalıştırma izinleri (yalnızca giriş yapmış kullanıcılara)
revoke all on public.invite_codes from anon, authenticated;
revoke all on public.invite_code_attempts from anon, authenticated;
revoke all on function public._gen_kamus_invite_code() from public, anon, authenticated;
revoke all on function public.create_invite_code(text, text, int) from public, anon;
revoke all on function public.list_recent_invite_codes() from public, anon;
revoke all on function public.redeem_invite_code(text) from public, anon;

grant execute on function public.is_admin(uuid) to anon, authenticated;
grant execute on function public.create_invite_code(text, text, int) to authenticated;
grant execute on function public.list_recent_invite_codes() to authenticated;
grant execute on function public.redeem_invite_code(text) to authenticated;
