-- Kâmûs: Akış Paragraf Paylaşımı Güncellemesi (2.000 karakter + >400 kr Arapça içerik şartı)
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (tarayıcı çevirisini kapatın).
-- Mevcut gönderileriniz ve ayarlarınız korunur.

-- 1. Mevcut body uzunluk kısıtını 2000 karaktere yükselt (eski kısıt adı ne olursa olsun güvenle değiştirir)
do $$
declare
  v_con text;
begin
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.feed_posts'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%body%'
  loop
    execute format('alter table public.feed_posts drop constraint %I', v_con);
  end loop;
end;
$$;

alter table public.feed_posts
  add constraint feed_posts_body_check
  check (char_length(trim(body)) >= 1 and char_length(body) <= 2000);

-- 2. create_feed_post RPC güncelle:
--    - 1..2000 karakter
--    - 400 karakteri aşan gönderilerde en az 2 temel Arapça harf şart (Yetkililer muaf)
--    - Günlük sınırsız, 10 sn bekleme ve link kısıtı (yalnızca Yetkili) aynen korunur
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

grant execute on function public.create_feed_post(text) to authenticated;
