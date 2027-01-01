-- Kâmûs: Akış Soru (Quiz) Modülü
-- Supabase Dashboard -> SQL Editor'de bir kez çalıştırın (tarayıcı çevirisini kapatın).
-- Gereksinim: supabase/contributions.sql, supabase/feed.sql, supabase/feed_paragraphs_upgrade.sql
--             ve supabase/feed_comments.sql daha önce çalıştırılmış olmalı.
-- Mevcut gönderiler, yorumlar ve ayarlar korunur.

-- 1. feed_posts tablosuna gönderi türü ekle ('text' | 'quiz')
alter table public.feed_posts
  add column if not exists post_type text not null default 'text';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.feed_posts'::regclass
      and conname = 'feed_posts_post_type_check'
  ) then
    alter table public.feed_posts
      add constraint feed_posts_post_type_check
      check (post_type in ('text', 'quiz'));
  end if;
end;
$$;

-- 2. Soru meta tablosu (herkese açık — doğru şık ve çözüm BURADA TUTULMAZ!)
create table if not exists public.feed_quizzes (
  post_id uuid primary key references public.feed_posts(id) on delete cascade,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 5),
  comment_mode text not null default 'open' check (comment_mode in ('open', 'after_answer', 'closed')),
  vote_counts jsonb not null default '[]'::jsonb,
  total_votes integer not null default 0 check (total_votes >= 0),
  created_at timestamptz not null default now()
);

alter table public.feed_quizzes enable row level security;

drop policy if exists "feed_quizzes_select_public" on public.feed_quizzes;
create policy "feed_quizzes_select_public"
  on public.feed_quizzes
  for select
  using (
    exists (
      select 1 from public.feed_posts fp
      where fp.id = feed_quizzes.post_id
        and (fp.is_hidden = false or fp.author_id = auth.uid() or public.is_admin(auth.uid()))
    )
  );

-- 3. Korumalı cevap anahtarı tablosu (doğru şık ve çözüm — istemciye doğrudan AÇILMAZ!)
--    Yalnızca security definer RPC'ler üzerinden okunur.
create table if not exists public.feed_quiz_answers (
  post_id uuid primary key references public.feed_quizzes(post_id) on delete cascade,
  correct_index integer not null check (correct_index >= 0 and correct_index <= 4),
  explanation text check (explanation is null or char_length(explanation) <= 600)
);

alter table public.feed_quiz_answers enable row level security;
revoke all on public.feed_quiz_answers from anon, authenticated;

-- 4. Giriş yapan kullanıcıların kilitli oyları (soru başına 1 kez, değiştirilemez)
create table if not exists public.feed_quiz_votes (
  post_id uuid not null references public.feed_quizzes(post_id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  selected_index integer not null check (selected_index >= 0 and selected_index <= 4),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists idx_feed_quiz_votes_user
  on public.feed_quiz_votes (user_id, created_at desc);

alter table public.feed_quiz_votes enable row level security;

drop policy if exists "feed_quiz_votes_select_own" on public.feed_quiz_votes;
create policy "feed_quiz_votes_select_own"
  on public.feed_quiz_votes
  for select
  using (auth.uid() is not null and user_id = auth.uid());

-- Oy sayılarını feed_quizzes üzerinde güncelleyen tetikleyici
create or replace function public.sync_feed_quiz_vote_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post_id uuid;
  v_opt_len integer;
  v_counts jsonb;
  v_total integer;
begin
  v_post_id := coalesce(new.post_id, old.post_id);

  select jsonb_array_length(options)
    into v_opt_len
  from public.feed_quizzes
  where post_id = v_post_id;

  if v_opt_len is null or v_opt_len < 2 then
    return null;
  end if;

  select
    coalesce(
      jsonb_agg(coalesce(cnt, 0) order by idx),
      '[]'::jsonb
    ),
    coalesce(sum(coalesce(cnt, 0)), 0)::integer
    into v_counts, v_total
  from generate_series(0, v_opt_len - 1) as g(idx)
  left join (
    select selected_index, count(*)::integer as cnt
    from public.feed_quiz_votes
    where post_id = v_post_id
    group by selected_index
  ) v on v.selected_index = g.idx;

  update public.feed_quizzes
  set vote_counts = v_counts,
      total_votes = v_total
  where post_id = v_post_id;

  return null;
end;
$$;

drop trigger if exists trg_sync_feed_quiz_vote_counts on public.feed_quiz_votes;
create trigger trg_sync_feed_quiz_vote_counts
  after insert or delete on public.feed_quiz_votes
  for each row
  execute function public.sync_feed_quiz_vote_counts();

-- 5. feed_comments okuma kuralını güncelle: 'closed' sorularda yorumlar gizli kalsın
drop policy if exists "feed_comments_select_public" on public.feed_comments;
create policy "feed_comments_select_public"
  on public.feed_comments
  for select
  using (
    exists (
      select 1
      from public.feed_posts fp
      left join public.feed_quizzes fq on fq.post_id = fp.id
      where fp.id = feed_comments.post_id
        and fp.is_hidden = false
        and (
          fp.post_type <> 'quiz'
          or fq.comment_mode is null
          or fq.comment_mode in ('open', 'after_answer')
          or fp.author_id = auth.uid()
          or public.is_admin(auth.uid())
        )
    )
  );

-- 6. create_feed_comment RPC güncelle: 'closed' ve 'after_answer' kurallarını sunucuda uygula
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
  v_post record;
  v_row public.feed_comments%rowtype;
  v_prof record;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select fp.id, fp.author_id, fp.post_type, fq.comment_mode
    into v_post
  from public.feed_posts fp
  left join public.feed_quizzes fq on fq.post_id = fp.id
  where fp.id = p_post_id and fp.is_hidden = false;

  if v_post.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if v_post.post_type = 'quiz' then
    if coalesce(v_post.comment_mode, 'open') = 'closed' then
      return jsonb_build_object('ok', false, 'error', 'comments_closed');
    end if;
    if coalesce(v_post.comment_mode, 'open') = 'after_answer'
       and v_post.author_id <> v_uid
       and not exists (
         select 1 from public.feed_quiz_votes
         where post_id = p_post_id and user_id = v_uid
       ) then
      return jsonb_build_object('ok', false, 'error', 'answer_required_to_comment');
    end if;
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

-- 7. Güvenli soru oluşturma RPC (giriş yapan herkes; 2..5 şık; link kısıtı + 10 sn bekleme)
create or replace function public.create_feed_quiz(
  p_body text,
  p_options jsonb,
  p_correct_index integer,
  p_explanation text default null,
  p_comment_mode text default 'open'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_expl text := nullif(trim(coalesce(p_explanation, '')), '');
  v_mode text := coalesce(nullif(trim(p_comment_mode), ''), 'open');
  v_is_auth boolean;
  v_last_at timestamptz;
  v_elapsed numeric;
  v_retry integer;
  v_clean_opts jsonb := '[]'::jsonb;
  v_opt_text text;
  v_opt_len integer;
  v_zeros jsonb := '[]'::jsonb;
  v_i integer;
  v_link_re text := '(https?://|www\.|t\.me/|bit\.ly/|tinyurl\.com/|[a-z0-9-]+\.(com|net|org|io|tr|me|co|edu|gov|app|link|info|xyz|dev)(/|\y))';
  v_post public.feed_posts%rowtype;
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

  if v_mode not in ('open', 'after_answer', 'closed') then
    v_mode := 'open';
  end if;

  if p_options is null or jsonb_typeof(p_options) <> 'array' then
    return jsonb_build_object('ok', false, 'error', 'invalid_options');
  end if;

  v_is_auth := public.is_authority(v_uid);

  for v_opt_text in
    select trim(value) from jsonb_array_elements_text(p_options)
  loop
    if char_length(v_opt_text) < 1 then
      return jsonb_build_object('ok', false, 'error', 'empty_option');
    end if;
    if char_length(v_opt_text) > 240 then
      return jsonb_build_object('ok', false, 'error', 'option_too_long');
    end if;
    if not v_is_auth and v_opt_text ~* v_link_re then
      return jsonb_build_object('ok', false, 'error', 'links_authority_only');
    end if;
    v_clean_opts := v_clean_opts || jsonb_build_array(v_opt_text);
  end loop;

  v_opt_len := jsonb_array_length(v_clean_opts);
  if v_opt_len < 2 or v_opt_len > 5 then
    return jsonb_build_object('ok', false, 'error', 'invalid_option_count');
  end if;

  if p_correct_index is null or p_correct_index < 0 or p_correct_index >= v_opt_len then
    return jsonb_build_object('ok', false, 'error', 'invalid_correct_index');
  end if;

  if v_expl is not null and char_length(v_expl) > 600 then
    return jsonb_build_object('ok', false, 'error', 'explanation_too_long');
  end if;

  if not v_is_auth and (
    v_body ~* v_link_re
    or (v_expl is not null and v_expl ~* v_link_re)
  ) then
    return jsonb_build_object('ok', false, 'error', 'links_authority_only');
  end if;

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

  for v_i in 0..(v_opt_len - 1) loop
    v_zeros := v_zeros || jsonb_build_array(0);
  end loop;

  insert into public.feed_posts (author_id, body, post_type)
  values (v_uid, v_body, 'quiz')
  returning * into v_post;

  insert into public.feed_quizzes (post_id, options, comment_mode, vote_counts, total_votes)
  values (v_post.id, v_clean_opts, v_mode, v_zeros, 0);

  insert into public.feed_quiz_answers (post_id, correct_index, explanation)
  values (v_post.id, p_correct_index, v_expl);

  select display_name, role, badge into v_prof
  from public.profiles
  where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'post', jsonb_build_object(
      'id', v_post.id,
      'author_id', v_post.author_id,
      'body', v_post.body,
      'post_type', 'quiz',
      'hype_count', v_post.hype_count,
      'comment_count', v_post.comment_count,
      'created_at', v_post.created_at,
      'display_name', coalesce(v_prof.display_name, 'Üye'),
      'role', coalesce(v_prof.role, 'member'),
      'badge', v_prof.badge,
      'quiz', jsonb_build_object(
        'options', v_clean_opts,
        'comment_mode', v_mode,
        'vote_counts', v_zeros,
        'total_votes', 0
      )
    ),
    'state', jsonb_build_object(
      'is_author', true,
      'selected_index', null,
      'correct_index', p_correct_index,
      'explanation', v_expl
    )
  );
end;
$$;

-- 8. Giriş yapan kullanıcı oy gönderme RPC (tek seferlik, kilitli; doğru şık ve çözümü döndürür)
create or replace function public.submit_quiz_vote(
  p_post_id uuid,
  p_selected_index integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_post record;
  v_quiz record;
  v_ans record;
  v_existing integer;
  v_opt_len integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select id, author_id, is_hidden, post_type
    into v_post
  from public.feed_posts
  where id = p_post_id and is_hidden = false and post_type = 'quiz';

  if v_post.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select options, vote_counts, total_votes
    into v_quiz
  from public.feed_quizzes
  where post_id = p_post_id;

  select correct_index, explanation
    into v_ans
  from public.feed_quiz_answers
  where post_id = p_post_id;

  if v_quiz.options is null or v_ans.correct_index is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  -- Soru sahibi kendi sorusuna oy atmaz; doğrudan sonucu görür
  if v_post.author_id = v_uid then
    return jsonb_build_object(
      'ok', true,
      'is_author', true,
      'selected_index', null,
      'correct_index', v_ans.correct_index,
      'explanation', v_ans.explanation,
      'vote_counts', v_quiz.vote_counts,
      'total_votes', v_quiz.total_votes
    );
  end if;

  select selected_index into v_existing
  from public.feed_quiz_votes
  where post_id = p_post_id and user_id = v_uid;

  if v_existing is not null then
    return jsonb_build_object(
      'ok', true,
      'already_voted', true,
      'is_author', false,
      'selected_index', v_existing,
      'correct_index', v_ans.correct_index,
      'explanation', v_ans.explanation,
      'vote_counts', v_quiz.vote_counts,
      'total_votes', v_quiz.total_votes
    );
  end if;

  v_opt_len := jsonb_array_length(v_quiz.options);
  if p_selected_index is null or p_selected_index < 0 or p_selected_index >= v_opt_len then
    return jsonb_build_object('ok', false, 'error', 'invalid_option');
  end if;

  insert into public.feed_quiz_votes (post_id, user_id, selected_index)
  values (p_post_id, v_uid, p_selected_index)
  on conflict (post_id, user_id) do nothing;

  select selected_index into v_existing
  from public.feed_quiz_votes
  where post_id = p_post_id and user_id = v_uid;

  select vote_counts, total_votes
    into v_quiz
  from public.feed_quizzes
  where post_id = p_post_id;

  return jsonb_build_object(
    'ok', true,
    'is_author', false,
    'selected_index', v_existing,
    'correct_index', v_ans.correct_index,
    'explanation', v_ans.explanation,
    'vote_counts', v_quiz.vote_counts,
    'total_votes', v_quiz.total_votes
  );
end;
$$;

-- 9. Misafir (girişsiz) cevap açıklama RPC — oy KAYDETMEZ, yalnızca doğru şıkkı ve çözümü döndürür
create or replace function public.reveal_quiz_answer_guest(p_post_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_post record;
  v_quiz record;
  v_ans record;
  v_existing integer;
begin
  select id, author_id, is_hidden, post_type
    into v_post
  from public.feed_posts
  where id = p_post_id and is_hidden = false and post_type = 'quiz';

  if v_post.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  -- Giriş yapmış kullanıcı oy vermeden cevabı önceden göremez
  if v_uid is not null and v_post.author_id <> v_uid then
    select selected_index into v_existing
    from public.feed_quiz_votes
    where post_id = p_post_id and user_id = v_uid;

    if v_existing is null then
      return jsonb_build_object('ok', false, 'error', 'vote_required');
    end if;
  end if;

  select vote_counts, total_votes
    into v_quiz
  from public.feed_quizzes
  where post_id = p_post_id;

  select correct_index, explanation
    into v_ans
  from public.feed_quiz_answers
  where post_id = p_post_id;

  if v_ans.correct_index is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  return jsonb_build_object(
    'ok', true,
    'correct_index', v_ans.correct_index,
    'explanation', v_ans.explanation,
    'vote_counts', coalesce(v_quiz.vote_counts, '[]'::jsonb),
    'total_votes', coalesce(v_quiz.total_votes, 0)
  );
end;
$$;

-- 10. Giriş yapan kullanıcının cevapladığı / sahibi olduğu soruların durumunu toplu getir
--     Cevaplanmamış başkasına ait sorular için HİÇBİR cevap verisi dönmez!
create or replace function public.get_my_quiz_states(p_post_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb := '{}'::jsonb;
  v_rec record;
begin
  if v_uid is null or p_post_ids is null or array_length(p_post_ids, 1) is null then
    return '{}'::jsonb;
  end if;

  for v_rec in
    select
      fp.id as post_id,
      (fp.author_id = v_uid) as is_author,
      fqv.selected_index,
      fqa.correct_index,
      fqa.explanation
    from public.feed_posts fp
    join public.feed_quiz_answers fqa on fqa.post_id = fp.id
    left join public.feed_quiz_votes fqv
      on fqv.post_id = fp.id and fqv.user_id = v_uid
    where fp.id = any(p_post_ids)
      and fp.post_type = 'quiz'
      and (fp.author_id = v_uid or fqv.user_id is not null)
  loop
    v_result := v_result || jsonb_build_object(
      v_rec.post_id::text,
      jsonb_build_object(
        'is_author', v_rec.is_author,
        'selected_index', v_rec.selected_index,
        'correct_index', v_rec.correct_index,
        'explanation', v_rec.explanation
      )
    );
  end loop;

  return v_result;
end;
$$;

-- 11. Açık erişim izinleri
grant usage on schema public to anon, authenticated;

grant select on public.feed_quizzes to anon, authenticated;
grant select on public.feed_quiz_votes to authenticated;

grant execute on function public.create_feed_comment(uuid, text) to authenticated;
grant execute on function public.create_feed_quiz(text, jsonb, integer, text, text) to authenticated;
grant execute on function public.submit_quiz_vote(uuid, integer) to authenticated;
grant execute on function public.reveal_quiz_answer_guest(uuid) to anon, authenticated;
grant execute on function public.get_my_quiz_states(uuid[]) to authenticated;

-- 12. Canlı güncelleme (Realtime) yayınını aç
do $$
begin
  alter publication supabase_realtime add table public.feed_quizzes;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
