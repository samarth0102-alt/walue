-- Walue database schema (Supabase / Postgres), exported 2026-12-30

-- Tables

create table public.walue_emotes (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  code text not null,
  img text,
  created_at timestamp with time zone not null default now(),
  path text
);

create table public.walue_errors (
  id bigint generated always as identity not null,
  user_id uuid default auth.uid(),
  at timestamp with time zone not null default now(),
  kind text,
  msg text,
  stack text,
  url text,
  ua text,
  ver text
);

create table public.walue_files (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  page_id uuid not null,
  name text not null,
  path text not null,
  ai_path text,
  mime text not null,
  size bigint not null default 0,
  width integer,
  height integer,
  pages integer,
  text text,
  created_at timestamp with time zone not null default now()
);

create table public.walue_folders (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null,
  sport text not null default 'tennis'::text,
  "position" integer not null default 0,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  deleted_at timestamp with time zone,
  locked boolean not null default false,
  claude_ok boolean not null default false
);

create table public.walue_friend_group (
  owner_id uuid not null,
  friend_id uuid not null,
  group_id uuid not null
);

create table public.walue_friends (
  from_id uuid not null,
  to_id uuid not null,
  status text not null default 'pending'::text,
  created_at timestamp with time zone not null default now()
);

create table public.walue_group_shares (
  id uuid not null default gen_random_uuid(),
  owner_id uuid not null,
  group_id uuid not null,
  page_id uuid,
  tab_id uuid,
  can_edit boolean not null default false,
  created_at timestamp with time zone not null default now()
);

create table public.walue_groups (
  id uuid not null default gen_random_uuid(),
  owner_id uuid not null,
  name text not null,
  "position" integer not null default 0,
  created_at timestamp with time zone not null default now()
);

create table public.walue_lock (
  user_id uuid not null,
  pin_hash text not null,
  fails integer not null default 0,
  wait_until timestamp with time zone,
  updated_at timestamp with time zone not null default now(),
  dek_wrap text,
  dek_salt text,
  dek_id text,
  dek_iter integer
);

create table public.walue_mcp_clients (
  client_id text not null default encode(gen_random_bytes(16), 'hex'::text),
  name text not null default 'MCP client'::text,
  redirect_uris text[] not null,
  created_at timestamp with time zone not null default now()
);

create table public.walue_mcp_codes (
  code_hash text not null,
  client_id text not null,
  user_id uuid not null,
  redirect_uri text not null,
  challenge text not null,
  scope text,
  expires_at timestamp with time zone not null,
  used boolean not null default false
);

create table public.walue_mcp_tokens (
  id bigint not null default nextval('walue_mcp_tokens_id_seq'::regclass),
  client_id text not null,
  user_id uuid not null,
  access_hash text not null,
  refresh_hash text not null,
  access_expires timestamp with time zone not null,
  refresh_expires timestamp with time zone not null,
  created_at timestamp with time zone not null default now(),
  last_used timestamp with time zone
);

create table public.walue_pages (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  folder_id uuid not null,
  tab_id uuid,
  title text not null default ''::text,
  body text not null default ''::text,
  entry_date date not null default CURRENT_DATE,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  source text,
  claude_at timestamp with time zone,
  deleted_at timestamp with time zone,
  deleted_with uuid,
  li_posted_at timestamp with time zone,
  li_url text,
  locked boolean not null default false,
  claude_ok boolean not null default false,
  ai_by text,
  synced_at timestamp with time zone not null default now(),
  enc jsonb
);

create table public.walue_profile (
  user_id uuid not null default auth.uid(),
  body text not null default ''::text,
  updated_at timestamp with time zone not null default now()
);

create table public.walue_shares (
  id uuid not null default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  to_id uuid not null,
  page_id uuid,
  tab_id uuid,
  can_edit boolean not null default false,
  created_at timestamp with time zone not null default now(),
  seen_at timestamp with time zone,
  via_group uuid
);

create table public.walue_tabs (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  folder_id uuid not null,
  name text not null,
  "position" integer not null default 0,
  created_at timestamp with time zone not null default now()
);

create table public.walue_upload_stage (
  id uuid not null default gen_random_uuid(),
  secret text not null default encode(gen_random_bytes(24), 'hex'::text),
  path text not null,
  mime text not null,
  b64 text not null,
  created_at timestamp with time zone not null default now()
);

create table public.walue_users (
  user_id uuid not null default auth.uid(),
  username text not null,
  created_at timestamp with time zone not null default now(),
  display_name text,
  bio text,
  avatar_path text,
  avatar_color text,
  username_changed_at timestamp with time zone,
  groups_seeded boolean not null default false
);

-- Constraints

alter table public.walue_emotes add constraint walue_emotes_user_id_code_key UNIQUE (user_id, code);
alter table public.walue_emotes add constraint walue_emotes_pkey PRIMARY KEY (id);
alter table public.walue_emotes add constraint walue_emotes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_emotes add constraint walue_emotes_code_check CHECK ((code ~ '^[a-z0-9_]{2,16}$'::text));
alter table public.walue_emotes add constraint walue_emotes_has_pic CHECK (((img IS NOT NULL) OR (path IS NOT NULL)));
alter table public.walue_emotes add constraint walue_emotes_img_check CHECK (((img ~~ 'data:image/%'::text) AND (length(img) <= 400000)));
alter table public.walue_emotes add constraint walue_emotes_path_own CHECK (((path IS NULL) OR (path ~~ ((user_id)::text || '/emotes/%'::text))));
alter table public.walue_errors add constraint walue_errors_pkey PRIMARY KEY (id);
alter table public.walue_errors add constraint walue_errors_kind_check CHECK ((length(kind) <= 40));
alter table public.walue_errors add constraint walue_errors_msg_check CHECK ((length(msg) <= 1000));
alter table public.walue_errors add constraint walue_errors_stack_check CHECK ((length(stack) <= 4000));
alter table public.walue_errors add constraint walue_errors_ua_check CHECK ((length(ua) <= 300));
alter table public.walue_errors add constraint walue_errors_url_check CHECK ((length(url) <= 500));
alter table public.walue_errors add constraint walue_errors_ver_check CHECK ((length(ver) <= 40));
alter table public.walue_files add constraint walue_files_pkey PRIMARY KEY (id);
alter table public.walue_files add constraint walue_files_page_id_fkey FOREIGN KEY (page_id) REFERENCES walue_pages(id) ON DELETE CASCADE;
alter table public.walue_files add constraint walue_files_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_folders add constraint walue_folders_pkey PRIMARY KEY (id);
alter table public.walue_folders add constraint walue_folders_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_friend_group add constraint walue_friend_group_pkey PRIMARY KEY (owner_id, friend_id);
alter table public.walue_friend_group add constraint walue_friend_group_friend_id_fkey FOREIGN KEY (friend_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_friend_group add constraint walue_friend_group_group_id_fkey FOREIGN KEY (group_id) REFERENCES walue_groups(id) ON DELETE CASCADE;
alter table public.walue_friend_group add constraint walue_friend_group_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_friends add constraint walue_friends_pkey PRIMARY KEY (from_id, to_id);
alter table public.walue_friends add constraint walue_friends_from_id_fkey FOREIGN KEY (from_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_friends add constraint walue_friends_to_id_fkey FOREIGN KEY (to_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_friends add constraint walue_friends_check CHECK ((from_id <> to_id));
alter table public.walue_friends add constraint walue_friends_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text])));
alter table public.walue_group_shares add constraint walue_group_shares_pkey PRIMARY KEY (id);
alter table public.walue_group_shares add constraint walue_group_shares_group_id_fkey FOREIGN KEY (group_id) REFERENCES walue_groups(id) ON DELETE CASCADE;
alter table public.walue_group_shares add constraint walue_group_shares_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_group_shares add constraint walue_group_shares_page_id_fkey FOREIGN KEY (page_id) REFERENCES walue_pages(id) ON DELETE CASCADE;
alter table public.walue_group_shares add constraint walue_group_shares_tab_id_fkey FOREIGN KEY (tab_id) REFERENCES walue_tabs(id) ON DELETE CASCADE;
alter table public.walue_group_shares add constraint walue_group_shares_check CHECK (((page_id IS NULL) <> (tab_id IS NULL)));
alter table public.walue_groups add constraint walue_groups_pkey PRIMARY KEY (id);
alter table public.walue_groups add constraint walue_groups_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_groups add constraint walue_groups_name_check CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 24)));
alter table public.walue_lock add constraint walue_lock_pkey PRIMARY KEY (user_id);
alter table public.walue_lock add constraint walue_lock_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_mcp_clients add constraint walue_mcp_clients_pkey PRIMARY KEY (client_id);
alter table public.walue_mcp_codes add constraint walue_mcp_codes_pkey PRIMARY KEY (code_hash);
alter table public.walue_mcp_codes add constraint walue_mcp_codes_client_id_fkey FOREIGN KEY (client_id) REFERENCES walue_mcp_clients(client_id) ON DELETE CASCADE;
alter table public.walue_mcp_codes add constraint walue_mcp_codes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_mcp_tokens add constraint walue_mcp_tokens_access_hash_key UNIQUE (access_hash);
alter table public.walue_mcp_tokens add constraint walue_mcp_tokens_refresh_hash_key UNIQUE (refresh_hash);
alter table public.walue_mcp_tokens add constraint walue_mcp_tokens_pkey PRIMARY KEY (id);
alter table public.walue_mcp_tokens add constraint walue_mcp_tokens_client_id_fkey FOREIGN KEY (client_id) REFERENCES walue_mcp_clients(client_id) ON DELETE CASCADE;
alter table public.walue_mcp_tokens add constraint walue_mcp_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_pages add constraint walue_pages_pkey PRIMARY KEY (id);
alter table public.walue_pages add constraint walue_pages_folder_id_fkey FOREIGN KEY (folder_id) REFERENCES walue_folders(id) ON DELETE CASCADE;
alter table public.walue_pages add constraint walue_pages_tab_id_fkey FOREIGN KEY (tab_id) REFERENCES walue_tabs(id) ON DELETE SET NULL;
alter table public.walue_pages add constraint walue_pages_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_profile add constraint walue_profile_pkey PRIMARY KEY (user_id);
alter table public.walue_profile add constraint walue_profile_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_shares add constraint walue_shares_pkey PRIMARY KEY (id);
alter table public.walue_shares add constraint walue_shares_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_shares add constraint walue_shares_page_id_fkey FOREIGN KEY (page_id) REFERENCES walue_pages(id) ON DELETE CASCADE;
alter table public.walue_shares add constraint walue_shares_tab_id_fkey FOREIGN KEY (tab_id) REFERENCES walue_tabs(id) ON DELETE CASCADE;
alter table public.walue_shares add constraint walue_shares_to_id_fkey FOREIGN KEY (to_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_shares add constraint walue_shares_via_group_fkey FOREIGN KEY (via_group) REFERENCES walue_groups(id) ON DELETE CASCADE;
alter table public.walue_shares add constraint walue_shares_check CHECK (((page_id IS NULL) <> (tab_id IS NULL)));
alter table public.walue_shares add constraint walue_shares_check1 CHECK ((owner_id <> to_id));
alter table public.walue_tabs add constraint walue_tabs_pkey PRIMARY KEY (id);
alter table public.walue_tabs add constraint walue_tabs_folder_id_fkey FOREIGN KEY (folder_id) REFERENCES walue_folders(id) ON DELETE CASCADE;
alter table public.walue_tabs add constraint walue_tabs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_upload_stage add constraint walue_upload_stage_pkey PRIMARY KEY (id);
alter table public.walue_users add constraint walue_users_username_key UNIQUE (username);
alter table public.walue_users add constraint walue_users_pkey PRIMARY KEY (user_id);
alter table public.walue_users add constraint walue_users_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walue_users add constraint walue_users_avatar_color_check CHECK (((avatar_color IS NULL) OR (avatar_color ~ '^#[0-9A-Fa-f]{6}$'::text)));
alter table public.walue_users add constraint walue_users_bio_check CHECK (((bio IS NULL) OR (char_length(bio) <= 80)));
alter table public.walue_users add constraint walue_users_check CHECK (((avatar_path IS NULL) OR (avatar_path ~~ ((user_id)::text || '/%'::text))));
alter table public.walue_users add constraint walue_users_display_name_check CHECK (((display_name IS NULL) OR ((char_length(display_name) >= 1) AND (char_length(display_name) <= 40))));
alter table public.walue_users add constraint walue_users_username_check CHECK ((username ~ '^[a-z0-9._]{3,20}$'::text));

-- Indexes

CREATE INDEX walue_files_page ON public.walue_files USING btree (page_id);
CREATE INDEX walue_files_user ON public.walue_files USING btree (user_id);
CREATE INDEX walue_folders_user ON public.walue_folders USING btree (user_id, "position");
CREATE INDEX walue_friend_group_g ON public.walue_friend_group USING btree (group_id);
CREATE INDEX walue_friends_to ON public.walue_friends USING btree (to_id);
CREATE UNIQUE INDEX walue_group_shares_page ON public.walue_group_shares USING btree (group_id, page_id) WHERE (page_id IS NOT NULL);
CREATE UNIQUE INDEX walue_group_shares_tab ON public.walue_group_shares USING btree (group_id, tab_id) WHERE (tab_id IS NOT NULL);
CREATE UNIQUE INDEX walue_groups_name ON public.walue_groups USING btree (owner_id, lower(name));
CREATE INDEX walue_mcp_tokens_user ON public.walue_mcp_tokens USING btree (user_id);
CREATE INDEX walue_pages_folder ON public.walue_pages USING btree (folder_id);
CREATE INDEX walue_pages_user_synced ON public.walue_pages USING btree (user_id, synced_at);
CREATE INDEX walue_pages_user_updated ON public.walue_pages USING btree (user_id, updated_at DESC);
CREATE UNIQUE INDEX walue_shares_page ON public.walue_shares USING btree (owner_id, to_id, page_id) WHERE (page_id IS NOT NULL);
CREATE UNIQUE INDEX walue_shares_tab ON public.walue_shares USING btree (owner_id, to_id, tab_id) WHERE (tab_id IS NOT NULL);
CREATE INDEX walue_shares_to ON public.walue_shares USING btree (to_id);
CREATE INDEX walue_shares_via ON public.walue_shares USING btree (via_group) WHERE (via_group IS NOT NULL);
CREATE INDEX walue_tabs_folder ON public.walue_tabs USING btree (folder_id, "position");

-- Functions

CREATE OR REPLACE FUNCTION public.walue_are_friends(a uuid, b uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists(select 1 from walue_friends where status='accepted' and ((from_id=a and to_id=b) or (from_id=b and to_id=a)))
$function$
;
CREATE OR REPLACE FUNCTION public.walue_bin()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); paths text[];
begin
  if uid is null then raise exception 'not signed in'; end if;
  select coalesce(array_agg(x.p),'{}') into paths from (
    select unnest(array[f.path, f.ai_path]) p from walue_files f join walue_pages pg on pg.id=f.page_id
    where pg.user_id=uid and pg.deleted_at < now()-interval '30 days') x where x.p is not null;
  delete from walue_pages where user_id=uid and deleted_at < now()-interval '30 days';
  delete from walue_folders where user_id=uid and deleted_at < now()-interval '30 days';
  return json_build_object('purged_paths',paths,
    'folders',coalesce((select json_agg(json_build_object('id',f.id,'name',f.name,'sport',f.sport,'deleted_at',f.deleted_at,
        'pages',(select count(*) from walue_pages p where p.deleted_with=f.id)) order by f.deleted_at desc) from walue_folders f where f.user_id=uid and f.deleted_at is not null),'[]'),
    'pages',coalesce((select json_agg(json_build_object('id',p.id,'title',coalesce(nullif(p.title,''),'Untitled'),'folder',f.name,'folder_deleted',f.deleted_at is not null,'deleted_at',p.deleted_at,'snippet',left(regexp_replace(p.body,'\s+',' ','g'),120)) order by p.deleted_at desc)
        from walue_pages p join walue_folders f on f.id=p.folder_id where p.user_id=uid and p.deleted_at is not null and p.deleted_with is null),'[]'));
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_can_see_avatar(p_owner text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p_owner = auth.uid()::text or exists(select 1 from walue_friends f where
    (f.status='accepted' and ((f.from_id::text=p_owner and f.to_id=auth.uid()) or (f.to_id::text=p_owner and f.from_id=auth.uid())))
    or (f.status='pending' and f.from_id::text=p_owner and f.to_id=auth.uid()))
$function$
;
CREATE OR REPLACE FUNCTION public.walue_check_pin(p_pin text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r walue_lock;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into r from walue_lock where user_id=auth.uid() for update;
  if not found then return json_build_object('ok',false,'no_pin',true); end if;
  if r.wait_until is not null and r.wait_until > now() then
    return json_build_object('ok',false,'wait',ceil(extract(epoch from r.wait_until-now())));
  end if;
  if extensions.crypt(coalesce(p_pin,''), r.pin_hash) = r.pin_hash then
    update walue_lock set fails=0, wait_until=null where user_id=auth.uid();
    return json_build_object('ok',true,'key',case when r.dek_wrap is null then null else json_build_object('wrap',r.dek_wrap,'salt',r.dek_salt,'id',r.dek_id,'iter',r.dek_iter) end);
  end if;
  update walue_lock set fails=fails+1, wait_until=case when fails+1>=5 then now()+make_interval(secs=>least(3600, 30*power(2,fails+1-5))) end where user_id=auth.uid()
    returning * into r;
  return json_build_object('ok',false,'left',greatest(0,5-r.fails),'wait',case when r.wait_until is not null then ceil(extract(epoch from r.wait_until-now())) end);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_emotes_cap()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if (select count(*) from walue_emotes where user_id = new.user_id) >= 200 then
    raise exception 'You can have up to 200 emotes. Delete one to add another.';
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_errors_cap()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if (select count(*) from walue_errors where at > now()-interval '1 hour' and user_id is not distinct from new.user_id) >= 200 then return null; end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_friend_add(p_name text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); them uuid; n text := lower(trim(ltrim(coalesce(p_name,''),'@')));
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not exists(select 1 from walue_users where user_id=me) then raise exception 'Pick your username first'; end if;
  select user_id into them from walue_users where username=n;
  if them is null then raise exception 'Nobody is called @%', n; end if;
  if them=me then raise exception 'That''s you'; end if;
  if exists(select 1 from walue_friends where status='accepted' and ((from_id=me and to_id=them) or (from_id=them and to_id=me))) then return json_build_object('ok',true,'status','friends'); end if;
  if exists(select 1 from walue_friends where from_id=them and to_id=me) then
    update walue_friends set status='accepted' where from_id=them and to_id=me;
    return json_build_object('ok',true,'status','friends');
  end if;
  if (select count(*) from walue_friends where from_id=me and status='pending' and created_at>now()-interval '1 day') >= 30 then raise exception 'That''s a lot of requests today. Try again tomorrow'; end if;
  insert into walue_friends(from_id,to_id) values (me,them) on conflict do nothing;
  return json_build_object('ok',true,'status','sent');
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_friend_answer(p_from uuid, p_accept boolean)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_accept then update walue_friends set status='accepted' where from_id=p_from and to_id=auth.uid();
  else delete from walue_friends where from_id=p_from and to_id=auth.uid() and status='pending'; end if;
  return json_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_friend_group_set(p_friend uuid, p_group uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if p_group is null then delete from walue_friend_group where owner_id=me and friend_id=p_friend;
  else
    if not walue_are_friends(me,p_friend) then raise exception 'You can only group your friends'; end if;
    if not exists(select 1 from walue_groups where id=p_group and owner_id=me) then raise exception 'That group is gone'; end if;
    insert into walue_friend_group(owner_id,friend_id,group_id) values (me,p_friend,p_group)
      on conflict (owner_id,friend_id) do update set group_id=excluded.group_id;
  end if;
  perform walue_group_resync(me);
  return json_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_friend_remove(p_other uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  delete from walue_friends where (from_id=me and to_id=p_other) or (from_id=p_other and to_id=me);
  delete from walue_shares where (owner_id=me and to_id=p_other) or (owner_id=p_other and to_id=me);
  delete from walue_friend_group where (owner_id=me and friend_id=p_other) or (owner_id=p_other and friend_id=me);
  return json_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_friends_list()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  perform walue_seed_groups(me);
  return json_build_object(
    'me',(select username from walue_users where user_id=me),
    'profile',(select json_build_object('username',username,'name',display_name,'bio',bio,'avatar',avatar_path,'color',avatar_color,'username_changed_at',username_changed_at) from walue_users where user_id=me),
    'groups',coalesce((select json_agg(json_build_object('id',g.id,'name',g.name,'position',g.position) order by g.position, g.created_at) from walue_groups g where g.owner_id=me),'[]'::json),
    'people',coalesce((select json_agg(x order by x.status, lower(coalesce(x.name,x.username))) from (
      select case when f.status='accepted' then 'friend' when f.from_id=me then 'sent' else 'request' end status,
             u.user_id id, u.username, f.created_at,
             case when f.status='accepted' or f.to_id=me then u.display_name end name,
             case when f.status='accepted' or f.to_id=me then u.bio end bio,
             case when f.status='accepted' or f.to_id=me then u.avatar_path end avatar,
             case when f.status='accepted' or f.to_id=me then u.avatar_color end color,
             (select fg.group_id from walue_friend_group fg where fg.owner_id=me and fg.friend_id=u.user_id) group_id,
             (select count(*) from walue_shares s where (s.owner_id=me and s.to_id=u.user_id) or (s.owner_id=u.user_id and s.to_id=me)) shared,
             (select count(*) from walue_shares s where s.owner_id=me and s.to_id=u.user_id) i_shared,
             (select count(*) from walue_shares s where s.owner_id=u.user_id and s.to_id=me) they_shared
      from walue_friends f join walue_users u on u.user_id = case when f.from_id=me then f.to_id else f.from_id end
      where f.from_id=me or f.to_id=me) x),'[]'::json));
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_group_add(p_name text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); n text := trim(coalesce(p_name,'')); gid uuid;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if char_length(n) not between 1 and 24 then raise exception 'Group names are 1 to 24 letters'; end if;
  if (select count(*) from walue_groups where owner_id=me) >= 20 then raise exception 'That''s the most groups you can have'; end if;
  if exists(select 1 from walue_groups where owner_id=me and lower(name)=lower(n)) then raise exception 'You already have a group called %', n; end if;
  insert into walue_groups(owner_id,name,position) values (me,n,coalesce((select max(position)+1 from walue_groups where owner_id=me),0)) returning id into gid;
  return json_build_object('ok',true,'id',gid,'name',n);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_group_delete(p_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from walue_groups where id=p_id and owner_id=auth.uid();
  return json_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_group_rename(p_id uuid, p_name text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); n text := trim(coalesce(p_name,''));
begin
  if char_length(n) not between 1 and 24 then raise exception 'Group names are 1 to 24 letters'; end if;
  if exists(select 1 from walue_groups where owner_id=me and lower(name)=lower(n) and id<>p_id) then raise exception 'You already have a group called %', n; end if;
  update walue_groups set name=n where id=p_id and owner_id=me;
  return json_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_group_resync(p_owner uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from walue_shares s where s.owner_id=p_owner and s.via_group is not null and not exists(
    select 1 from walue_group_shares g join walue_friend_group fg on fg.group_id=g.group_id and fg.owner_id=g.owner_id
    where g.group_id=s.via_group and fg.friend_id=s.to_id and (g.page_id=s.page_id or g.tab_id=s.tab_id) and walue_are_friends(p_owner,s.to_id));
  update walue_shares s set can_edit=g.can_edit from walue_group_shares g
    where s.owner_id=p_owner and s.via_group=g.group_id and (g.page_id=s.page_id or g.tab_id=s.tab_id) and s.can_edit<>g.can_edit;
  insert into walue_shares(owner_id,to_id,page_id,can_edit,via_group)
    select distinct on (fg.friend_id,g.page_id) p_owner,fg.friend_id,g.page_id,g.can_edit,g.group_id from walue_group_shares g
    join walue_friend_group fg on fg.group_id=g.group_id and fg.owner_id=g.owner_id
    where g.owner_id=p_owner and g.page_id is not null and walue_are_friends(p_owner,fg.friend_id)
    on conflict (owner_id,to_id,page_id) where page_id is not null do nothing;
  insert into walue_shares(owner_id,to_id,tab_id,can_edit,via_group)
    select distinct on (fg.friend_id,g.tab_id) p_owner,fg.friend_id,g.tab_id,g.can_edit,g.group_id from walue_group_shares g
    join walue_friend_group fg on fg.group_id=g.group_id and fg.owner_id=g.owner_id
    where g.owner_id=p_owner and g.tab_id is not null and walue_are_friends(p_owner,fg.friend_id)
    on conflict (owner_id,to_id,tab_id) where tab_id is not null do nothing;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_group_shares_of(p_page uuid, p_tab uuid)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(json_agg(json_build_object('id',g.group_id,'edit',g.can_edit)),'[]'::json) from walue_group_shares g
  where g.owner_id=auth.uid() and g.page_id is not distinct from p_page and g.tab_id is not distinct from p_tab
$function$
;
CREATE OR REPLACE FUNCTION public.walue_hidden(p walue_pages, f walue_folders)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select (p.locked and not p.claude_ok) or (f.locked and not f.claude_ok) or p.enc is not null
$function$
;
CREATE OR REPLACE FUNCTION public.walue_kind(m text, n text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case
    when m like 'image/%' then 'image'
    when m='application/pdf' then 'pdf'
    when m like '%wordprocessingml%' or m='application/msword' or n ~* '\.(docx?|odt|rtf)$' then 'word'
    when m like '%presentationml%' or m='application/vnd.ms-powerpoint' or n ~* '\.(pptx?|odp|key)$' then 'slides'
    when m like '%spreadsheetml%' or m='application/vnd.ms-excel' or n ~* '\.(xlsx?|ods|csv)$' then 'sheet'
    when m like 'text/%' or n ~* '\.(txt|md|json|py|js|ts|java|c|cpp|html|css|sql|tex)$' then 'text'
    when m like 'audio/%' then 'audio' when m like 'video/%' then 'video'
    else 'file' end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_about(p_token text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := walue_mcp_uid(p_token);
begin
  return json_build_object('about_me',coalesce((select body from walue_profile where user_id=uid),''),
    'updated_at',(select updated_at from walue_profile where user_id=uid));
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_add(p_token text, p_folder text, p_tab text, p_title text, p_body text, p_date date)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := walue_mcp_uid(p_token); app text := coalesce(walue_mcp_app(p_token),'claude'); f walue_folders; t walue_tabs; pid uuid;
begin
  if length(coalesce(p_body,'')) > 100000 then raise exception 'Page text is too long (100,000 characters max)'; end if;
  select * into f from walue_folders where user_id=uid and deleted_at is null and (id::text=p_folder or name ilike p_folder) order by position limit 1;
  if not found then raise exception 'No folder called "%". Use list_folders to see folder names.', p_folder; end if;
  if p_tab is not null and p_tab <> '' then
    select * into t from walue_tabs where folder_id=f.id and (id::text=p_tab or name ilike p_tab) limit 1;
    if not found then
      insert into walue_tabs(user_id,folder_id,name,position) values (uid,f.id,left(p_tab,30),(select count(*) from walue_tabs where folder_id=f.id)) returning * into t;
    end if;
  else
    select * into t from walue_tabs where folder_id=f.id order by position limit 1;
    if not found then insert into walue_tabs(user_id,folder_id,name,position) values (uid,f.id,'Notes',0) returning * into t; end if;
  end if;
  insert into walue_pages(user_id,folder_id,tab_id,title,body,entry_date,source,claude_at,ai_by)
  values (uid,f.id,t.id,left(coalesce(p_title,''),200),coalesce(p_body,''),coalesce(p_date,(now() at time zone 'Asia/Kolkata')::date),app,now(),app) returning id into pid;
  return json_build_object('id',pid,'folder',f.name,'tab',t.name);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_app(p_token text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
  select case when coalesce(c.name,'') ~* '(chatgpt|openai)' then 'chatgpt' else 'claude' end
  from walue_mcp_tokens t left join walue_mcp_clients c on c.client_id=t.client_id
  where t.access_hash = walue_mcp_h(coalesce(p_token,'')) limit 1 $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_append(p_token text, p_id uuid, p_text text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := walue_mcp_uid(p_token); app text := coalesce(walue_mcp_app(p_token),'claude'); p walue_pages;
begin
  if coalesce(trim(p_text),'')='' then raise exception 'Nothing to add'; end if;
  if length(p_text) > 50000 then raise exception 'Text is too long (50,000 characters max)'; end if;
  select pp.* into p from walue_pages pp join walue_folders f on f.id=pp.folder_id where pp.id=p_id and pp.user_id=uid and pp.deleted_at is null and not walue_hidden(pp,f) for update of pp;
  if not found then raise exception 'No page with that id (or it is locked). Use search_pages to find it.'; end if;
  if length(p.body)+length(p_text) > 200000 then raise exception 'That page is full (200,000 characters). Add a new page instead.'; end if;
  update walue_pages set body = case when coalesce(p.body,'')='' then p_text when right(p.body,1)=E'\n' then p.body||p_text else p.body||E'\n'||p_text end,
    updated_at=now(), claude_at=now(), ai_by=app where id=p_id;
  return json_build_object('id',p_id,'title',p.title,'added_characters',length(p_text));
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_check(p_token text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin perform walue_mcp_uid(p_token); return true; exception when others then return false; end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_client(p_id text)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object('client_id',client_id,'name',name,'redirect_uris',redirect_uris) from walue_mcp_clients where client_id = p_id $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_exchange(p_code text, p_verifier text, p_client text, p_redirect text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare k walue_mcp_codes; calc text;
begin
  select * into k from walue_mcp_codes where code_hash = walue_mcp_h(coalesce(p_code,'')) for update;
  if not found or k.used or k.expires_at < now() then raise exception 'invalid_grant'; end if;
  update walue_mcp_codes set used = true where code_hash = k.code_hash;
  if p_client is not null and p_client <> k.client_id then raise exception 'invalid_grant'; end if;
  if p_redirect is not null and p_redirect <> k.redirect_uri then raise exception 'invalid_grant'; end if;
  calc := rtrim(translate(encode(extensions.digest(coalesce(p_verifier,''),'sha256'),'base64'),'+/','-_'),'=');
  if calc <> k.challenge then raise exception 'invalid_grant'; end if;
  return walue_mcp_new_tokens(k.client_id, k.user_id);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_file(p_token text, p_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := walue_mcp_uid(p_token);
begin
  return (select json_build_object('id',f.id,'name',f.name,'mime',f.mime,'size',f.size,'kind',walue_kind(f.mime,f.name),
    'path',f.path,'ai_path',f.ai_path,'width',f.width,'height',f.height,'pages',f.pages,'text',left(f.text,60000),'text_length',length(f.text),'page',p.title,'page_id',p.id)
    from walue_files f join walue_pages p on p.id=f.page_id join walue_folders fo on fo.id=p.folder_id
    where f.id=p_id and f.user_id=uid and p.deleted_at is null and not walue_hidden(p,fo));
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_folders(p_token text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := walue_mcp_uid(p_token);
begin
  return coalesce((select json_agg(x order by x.position) from (
    select f.id, f.name, f.sport, f.position,
      case when f.locked and not f.claude_ok then 'Locked by the user with a PIN. Claude cannot read this folder.' end as note,
      (select count(*) from walue_pages p where p.folder_id=f.id and p.deleted_at is null and not walue_hidden(p,f)) as pages,
      (select max(p.updated_at) from walue_pages p where p.folder_id=f.id and p.deleted_at is null and not walue_hidden(p,f)) as last_edited,
      (select coalesce(json_agg(json_build_object('id',t.id,'name',t.name,'pages',(select count(*) from walue_pages p where p.tab_id=t.id and p.deleted_at is null and not walue_hidden(p,f))) order by t.position),'[]') from walue_tabs t where t.folder_id=f.id) as tabs
    from walue_folders f where f.user_id=uid and f.deleted_at is null) x),'[]');
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_h(t text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'extensions'
AS $function$ select encode(extensions.digest(t,'sha256'),'hex') $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_issue_code(p_client text, p_redirect text, p_challenge text, p_scope text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare c walue_mcp_clients; code text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into c from walue_mcp_clients where client_id = p_client;
  if not found then raise exception 'invalid_client'; end if;
  if not (p_redirect = any(c.redirect_uris)) then raise exception 'invalid_redirect_uri'; end if;
  if p_challenge is null or length(p_challenge) < 43 or length(p_challenge) > 128 then raise exception 'invalid_challenge'; end if;
  code := encode(extensions.gen_random_bytes(32),'hex');
  insert into walue_mcp_codes(code_hash, client_id, user_id, redirect_uri, challenge, scope, expires_at)
  values (walue_mcp_h(code), p_client, auth.uid(), p_redirect, p_challenge, left(p_scope,200), now() + interval '10 minutes');
  return code;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_new_tokens(p_client text, p_user uuid, p_row bigint DEFAULT NULL::bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare a text := encode(extensions.gen_random_bytes(32),'hex'); r text := encode(extensions.gen_random_bytes(32),'hex');
begin
  if p_row is null then
    insert into walue_mcp_tokens(client_id,user_id,access_hash,refresh_hash,access_expires,refresh_expires)
    values (p_client,p_user,walue_mcp_h(a),walue_mcp_h(r),now()+interval '7 days',now()+interval '180 days');
  else
    update walue_mcp_tokens set access_hash=walue_mcp_h(a), refresh_hash=walue_mcp_h(r), access_expires=now()+interval '7 days', refresh_expires=now()+interval '180 days' where id=p_row;
  end if;
  return json_build_object('access_token',a,'refresh_token',r,'token_type','Bearer','expires_in',604800,'scope','walue');
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_read(p_token text, p_ids uuid[])
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := walue_mcp_uid(p_token);
begin
  return coalesce((select json_agg(r) from (
    select p.id, f.name as folder, t.name as tab, coalesce(nullif(p.title,''),'Untitled') as title, p.entry_date as date, p.updated_at,
      case when p.source='claude' then 'added by Claude' when p.claude_at is not null then 'Claude added to it' end as claude, p.body as text,
      (select json_agg(json_build_object('id',x.id,'name',x.name,'type',walue_kind(x.mime,x.name),'size_kb',round(x.size/1024.0),'pages_or_slides',x.pages,'has_text',x.text is not null) order by x.created_at) from walue_files x where x.page_id=p.id) as attachments
    from walue_pages p join walue_folders f on f.id=p.folder_id left join walue_tabs t on t.id=p.tab_id
    where p.user_id=uid and p.deleted_at is null and f.deleted_at is null and not walue_hidden(p,f) and p.id = any(p_ids[1:20])) r),'[]');
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_refresh(p_refresh text, p_client text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare t walue_mcp_tokens;
begin
  select * into t from walue_mcp_tokens where refresh_hash = walue_mcp_h(coalesce(p_refresh,'')) for update;
  if not found or t.refresh_expires < now() or (p_client is not null and p_client <> t.client_id) then raise exception 'invalid_grant'; end if;
  return walue_mcp_new_tokens(t.client_id, t.user_id, t.id);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_register(p_name text, p_uris text[])
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u text; id text;
begin
  if p_uris is null or array_length(p_uris,1) is null or array_length(p_uris,1) > 10 then raise exception 'invalid_redirect_uri'; end if;
  foreach u in array p_uris loop
    if length(u) > 500 or not (u ~ '^https://[^\s]+$' or u ~ '^http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/[^\s]*)?$') then raise exception 'invalid_redirect_uri'; end if;
  end loop;
  insert into walue_mcp_clients(name, redirect_uris) values (left(coalesce(nullif(trim(p_name),''),'MCP client'),80), p_uris) returning client_id into id;
  return id;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_search(p_token text, p_query text, p_folder text, p_from date, p_to date, p_limit integer, p_full boolean)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare uid uuid := walue_mcp_uid(p_token); words text[]; lim int := least(greatest(coalesce(p_limit,20),1),50);
begin
  words := array(select lower(w) from unnest(regexp_split_to_array(trim(coalesce(p_query,'')),'\s+')) w where w<>'');
  return coalesce((select json_agg(r) from (
    select p.id, f.name as folder, t.name as tab, coalesce(nullif(p.title,''),'Untitled') as title, p.entry_date as date, p.updated_at,
      case when p.source='claude' then 'added by Claude' when p.claude_at is not null then 'Claude added to it' end as claude,
      case when coalesce(p_full,false) then left(p.body,20000) else left(regexp_replace(p.body,'\s+',' ','g'),280) end as text,
      length(p.body) as length,
      (select json_agg(json_build_object('id',x.id,'name',x.name,'type',walue_kind(x.mime,x.name))) from walue_files x where x.page_id=p.id) as attachments
    from walue_pages p join walue_folders f on f.id=p.folder_id left join walue_tabs t on t.id=p.tab_id
    cross join lateral (select lower(coalesce(p.title,'')||' '||coalesce(p.body,'')||' '||coalesce((select string_agg(x.name||' '||left(coalesce(x.text,''),50000),' ') from walue_files x where x.page_id=p.id),'')) as hay) h
    cross join lateral (select coalesce(min(case when strpos(h.hay,w)>0 then 1 else extensions.word_similarity(w,h.hay) end),1) as score from unnest(words) w) s
    where p.user_id=uid and p.deleted_at is null and f.deleted_at is null and not walue_hidden(p,f)
      and (p_folder is null or p_folder='' or f.id::text=p_folder or f.name ilike p_folder)
      and (p_from is null or p.entry_date>=p_from) and (p_to is null or p.entry_date<=p_to)
      and s.score >= 0.5
    order by case when cardinality(words)>0 then s.score end desc nulls last, p.entry_date desc nulls last, p.updated_at desc limit lim) r),'[]');
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_mcp_uid(p_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare t walue_mcp_tokens;
begin
  select * into t from walue_mcp_tokens where access_hash = walue_mcp_h(coalesce(p_token,''));
  if not found or t.access_expires < now() then raise exception 'invalid_token'; end if;
  update walue_mcp_tokens set last_used = now() where id = t.id and (last_used is null or last_used < now() - interval '5 minutes');
  return t.user_id;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_pages_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is not null and auth.uid() is distinct from old.user_id then
    if (to_jsonb(new) - array['title','body','updated_at','synced_at','entry_date']) is distinct from (to_jsonb(old) - array['title','body','updated_at','synced_at','entry_date']) then
      raise exception 'You can only change the words on a shared page';
    end if;
    if length(new.body) > 200000 or length(new.title) > 200 then raise exception 'That page is too long'; end if;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_pages_stamp()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin new.synced_at := clock_timestamp(); return new; end $function$
;
CREATE OR REPLACE FUNCTION public.walue_pin_status()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r walue_lock;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into r from walue_lock where user_id=auth.uid();
  if not found then return json_build_object('has_pin',false,'has_key',false); end if;
  return json_build_object('has_pin',true,'has_key',r.dek_wrap is not null,'key_id',r.dek_id);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_profile_set(p_name text, p_bio text, p_color text, p_avatar text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); nm text := nullif(trim(coalesce(p_name,'')),''); b text := nullif(trim(coalesce(p_bio,'')),''); old text;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not exists(select 1 from walue_users where user_id=me) then raise exception 'Pick your username first'; end if;
  if char_length(nm)>40 then raise exception 'Keep your name under 40 letters'; end if;
  if char_length(b)>80 then raise exception 'Keep your line under 80 letters'; end if;
  if p_color is not null and p_color !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'Pick one of the colours'; end if;
  if p_avatar is not null and p_avatar not like me::text||'/%' then raise exception 'That photo isn''t yours'; end if;
  select avatar_path into old from walue_users where user_id=me;
  update walue_users set display_name=nm, bio=b, avatar_color=p_color, avatar_path=p_avatar where user_id=me;
  return json_build_object('ok',true,'old_avatar',case when old is distinct from p_avatar then old end);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_purge(p_kind text, p_id uuid)
 RETURNS text[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); paths text[];
begin
  select coalesce(array_agg(x.p),'{}') into paths from (
    select unnest(array[f.path, f.ai_path]) p from walue_files f join walue_pages pg on pg.id=f.page_id
    where pg.user_id=uid and pg.deleted_at is not null and (case when p_kind='folder' then pg.deleted_with=p_id or pg.folder_id=p_id else pg.id=p_id end)) x where x.p is not null;
  if p_kind='folder' then delete from walue_folders where id=p_id and user_id=uid and deleted_at is not null;
  else delete from walue_pages where id=p_id and user_id=uid and deleted_at is not null; end if;
  return paths;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_reset_pin(p_new text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if coalesce((auth.jwt()->>'iat')::bigint,0) < extract(epoch from now())::bigint - 300 then raise exception 'Confirm your account password first'; end if;
  if length(coalesce(p_new,'')) < 4 or length(p_new) > 64 then raise exception 'Use 4 to 64 characters'; end if;
  insert into walue_lock(user_id,pin_hash,fails,wait_until,updated_at) values (auth.uid(), extensions.crypt(p_new, extensions.gen_salt('bf',8)),0,null,now())
  on conflict (user_id) do update set pin_hash=excluded.pin_hash, fails=0, wait_until=null, updated_at=now(), dek_wrap=null, dek_salt=null, dek_id=null, dek_iter=null;
  return json_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_restore(p_kind text, p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare fid uuid;
begin
  if p_kind='folder' then
    update walue_folders set deleted_at=null where id=p_id and user_id=auth.uid();
    update walue_pages set deleted_at=null, deleted_with=null where deleted_with=p_id and user_id=auth.uid();
  else
    update walue_pages set deleted_at=null, deleted_with=null where id=p_id and user_id=auth.uid() returning folder_id into fid;
    -- if its folder is in the bin too, bring the folder back (without its other binned pages)
    update walue_folders set deleted_at=null where id=fid and user_id=auth.uid() and deleted_at is not null;
  end if;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_seed_groups(me uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if exists(select 1 from walue_users where user_id=me and not groups_seeded) then
    insert into walue_groups(owner_id,name,position) values (me,'College',0),(me,'Friends',1),(me,'Work',2) on conflict do nothing;
    update walue_users set groups_seeded=true where user_id=me;
  end if;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_set_key(p_pin text, p_wrap text, p_salt text, p_id text, p_iter integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r walue_lock;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if length(coalesce(p_wrap,'')) not between 20 and 400 or length(coalesce(p_salt,'')) not between 8 and 100 or length(coalesce(p_id,'')) not between 4 and 40 or coalesce(p_iter,0) not between 100000 and 5000000 then raise exception 'Bad key'; end if;
  select * into r from walue_lock where user_id=auth.uid() for update;
  if not found then raise exception 'Set a PIN first'; end if;
  if extensions.crypt(coalesce(p_pin,''), r.pin_hash) <> r.pin_hash then raise exception 'Wrong PIN'; end if;
  if r.dek_wrap is not null then return json_build_object('ok',false,'exists',true,'key',json_build_object('wrap',r.dek_wrap,'salt',r.dek_salt,'id',r.dek_id,'iter',r.dek_iter)); end if;
  update walue_lock set dek_wrap=p_wrap, dek_salt=p_salt, dek_id=p_id, dek_iter=p_iter, updated_at=now() where user_id=auth.uid();
  return json_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_set_pin(p_new text, p_old text DEFAULT NULL::text, p_wrap text DEFAULT NULL::text, p_salt text DEFAULT NULL::text, p_iter integer DEFAULT NULL::integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r walue_lock;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if length(coalesce(p_new,'')) < 4 or length(p_new) > 64 then raise exception 'Use 4 to 64 characters'; end if;
  select * into r from walue_lock where user_id=auth.uid() for update;
  if found then
    if r.wait_until is not null and r.wait_until > now() then raise exception 'Too many tries. Wait % seconds.', ceil(extract(epoch from r.wait_until-now())); end if;
    if p_old is null or extensions.crypt(p_old, r.pin_hash) <> r.pin_hash then
      update walue_lock set fails=fails+1, wait_until=case when fails+1>=5 then now()+make_interval(secs=>least(3600, 30*power(2,fails+1-5))) end where user_id=auth.uid();
      raise exception 'Current PIN is wrong';
    end if;
    if r.dek_wrap is not null and (p_wrap is null or p_salt is null or p_iter is null) then raise exception 'Reload Walue and try again'; end if;
  end if;
  insert into walue_lock(user_id,pin_hash,fails,wait_until,updated_at) values (auth.uid(), extensions.crypt(p_new, extensions.gen_salt('bf',8)),0,null,now())
  on conflict (user_id) do update set pin_hash=excluded.pin_hash, fails=0, wait_until=null, updated_at=now(),
    dek_wrap=coalesce(p_wrap, walue_lock.dek_wrap), dek_salt=coalesce(p_salt, walue_lock.dek_salt), dek_iter=coalesce(p_iter, walue_lock.dek_iter);
  return json_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_set_username(p_name text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n text := lower(trim(ltrim(coalesce(p_name,''),'@'))); cur walue_users;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if n !~ '^[a-z0-9._]{3,20}$' then raise exception 'Use 3 to 20 letters, numbers, dots or underscores'; end if;
  if n ~ '^(walue|admin|support|claude|chatgpt|anthropic|openai)' then raise exception 'That one''s taken'; end if;
  if exists(select 1 from walue_users where username=n and user_id<>auth.uid()) then raise exception 'That one''s taken'; end if;
  select * into cur from walue_users where user_id=auth.uid();
  if cur.user_id is null then insert into walue_users(user_id,username) values (auth.uid(),n);
  elsif cur.username<>n then
    if cur.username_changed_at > now()-interval '30 days' then
      raise exception 'You can change your username again on %', to_char(cur.username_changed_at+interval '30 days','DD Mon');
    end if;
    update walue_users set username=n, username_changed_at=now() where user_id=auth.uid();
  end if;
  return json_build_object('ok',true,'username',n);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_share_of(p walue_pages, need_edit boolean)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p.deleted_at is null and not p.locked and p.enc is null
    and not exists(select 1 from walue_folders f where f.id=p.folder_id and (f.locked or f.deleted_at is not null))
    and exists(select 1 from walue_shares s where s.to_id=auth.uid() and s.owner_id=p.user_id and (s.page_id=p.id or s.tab_id=p.tab_id)
               and (not need_edit or s.can_edit) and walue_are_friends(s.owner_id,s.to_id))
$function$
;
CREATE OR REPLACE FUNCTION public.walue_share_set(p_page uuid, p_tab uuid, p_people json, p_groups json DEFAULT NULL::json)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); x json; n int := 0;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if (p_page is null) = (p_tab is null) then raise exception 'Share a page or a tab'; end if;
  if p_page is not null and not exists(select 1 from walue_pages p join walue_folders f on f.id=p.folder_id where p.id=p_page and p.user_id=me and p.deleted_at is null and not p.locked and p.enc is null and not f.locked) then raise exception 'Locked pages can''t be shared'; end if;
  if p_tab is not null and not exists(select 1 from walue_tabs t join walue_folders f on f.id=t.folder_id where t.id=p_tab and t.user_id=me and not f.locked) then raise exception 'Tabs in a locked folder can''t be shared'; end if;
  delete from walue_shares s where s.owner_id=me and s.via_group is null and s.page_id is not distinct from p_page and s.tab_id is not distinct from p_tab
    and s.to_id not in (select (e->>'id')::uuid from json_array_elements(coalesce(p_people,'[]'::json)) e);
  for x in select * from json_array_elements(coalesce(p_people,'[]'::json)) loop
    if not walue_are_friends(me,(x->>'id')::uuid) then continue; end if;
    if p_page is not null then
      insert into walue_shares(owner_id,to_id,page_id,can_edit) values (me,(x->>'id')::uuid,p_page,coalesce((x->>'edit')::boolean,false))
      on conflict (owner_id,to_id,page_id) where page_id is not null do update set can_edit=excluded.can_edit, via_group=null;
    else
      insert into walue_shares(owner_id,to_id,tab_id,can_edit) values (me,(x->>'id')::uuid,p_tab,coalesce((x->>'edit')::boolean,false))
      on conflict (owner_id,to_id,tab_id) where tab_id is not null do update set can_edit=excluded.can_edit, via_group=null;
    end if;
    n := n+1;
  end loop;
  if p_groups is not null then
    delete from walue_group_shares g where g.owner_id=me and g.page_id is not distinct from p_page and g.tab_id is not distinct from p_tab
      and g.group_id not in (select (e->>'id')::uuid from json_array_elements(p_groups) e);
    for x in select * from json_array_elements(p_groups) loop
      if not exists(select 1 from walue_groups where id=(x->>'id')::uuid and owner_id=me) then continue; end if;
      if p_page is not null then
        insert into walue_group_shares(owner_id,group_id,page_id,can_edit) values (me,(x->>'id')::uuid,p_page,coalesce((x->>'edit')::boolean,false))
        on conflict (group_id,page_id) where page_id is not null do update set can_edit=excluded.can_edit;
      else
        insert into walue_group_shares(owner_id,group_id,tab_id,can_edit) values (me,(x->>'id')::uuid,p_tab,coalesce((x->>'edit')::boolean,false))
        on conflict (group_id,tab_id) where tab_id is not null do update set can_edit=excluded.can_edit;
      end if;
    end loop;
  end if;
  perform walue_group_resync(me);
  return json_build_object('ok',true,'count',n);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_shared_with_me()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  return coalesce((select json_agg(x order by x.at desc) from (
    select s.id share_id, s.can_edit, s.created_at, s.seen_at, u.username owner, s.owner_id, u.display_name owner_name, u.avatar_path owner_avatar, u.avatar_color owner_color,
      case when s.page_id is not null then 'page' else 'tab' end kind,
      t.name tab_name,
      greatest(s.created_at, coalesce((select max(p.updated_at) from walue_pages p where (p.id=s.page_id or p.tab_id=s.tab_id) and walue_share_of(p,false)), s.created_at)) at,
      coalesce((select json_agg(json_build_object('id',p.id,'title',p.title,'entry_date',p.entry_date,'updated_at',p.updated_at,'snippet',left(regexp_replace(p.body,'\s+',' ','g'),160)) order by p.entry_date desc, p.updated_at desc)
        from walue_pages p where p.user_id=s.owner_id and (p.id=s.page_id or p.tab_id=s.tab_id) and walue_share_of(p,false)),'[]'::json) pages
    from walue_shares s join walue_users u on u.user_id=s.owner_id left join walue_tabs t on t.id=s.tab_id
    where s.to_id=me and walue_are_friends(s.owner_id,me)) x where json_array_length(x.pages)>0), '[]'::json);
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_shares_of(p_page uuid, p_tab uuid)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(json_agg(json_build_object('id',s.to_id,'edit',s.can_edit,'via',s.via_group)),'[]'::json) from walue_shares s
  where s.owner_id=auth.uid() and s.page_id is not distinct from p_page and s.tab_id is not distinct from p_tab
$function$
;
CREATE OR REPLACE FUNCTION public.walue_shares_seen(p_ids uuid[])
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update walue_shares set seen_at=now() where to_id=auth.uid() and id = any(p_ids) and seen_at is null
$function$
;
CREATE OR REPLACE FUNCTION public.walue_trash_folder(p_id uuid)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t timestamptz := now();
begin
  update walue_folders set deleted_at=t where id=p_id and user_id=auth.uid() and deleted_at is null;
  if not found then raise exception 'Folder not found'; end if;
  update walue_pages set deleted_at=t, deleted_with=p_id where folder_id=p_id and user_id=auth.uid() and deleted_at is null;
  return t;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_trash_page(p_id uuid)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t timestamptz := now();
begin
  update walue_pages set deleted_at=t, deleted_with=null where id=p_id and user_id=auth.uid() and deleted_at is null;
  if not found then raise exception 'Page not found'; end if;
  return t;
end $function$
;
CREATE OR REPLACE FUNCTION public.walue_username_free(p_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select lower(trim(coalesce(p_name,''))) ~ '^[a-z0-9._]{3,20}$'
     and lower(trim(p_name)) !~ '^(walue|admin|support|claude|chatgpt|anthropic|openai)'
     and not exists(select 1 from walue_users where username=lower(trim(p_name)) and user_id<>auth.uid())
$function$
;

-- Triggers

CREATE TRIGGER walue_emotes_cap BEFORE INSERT ON public.walue_emotes FOR EACH ROW EXECUTE FUNCTION walue_emotes_cap();
CREATE TRIGGER walue_errors_cap BEFORE INSERT ON public.walue_errors FOR EACH ROW EXECUTE FUNCTION walue_errors_cap();
CREATE TRIGGER walue_pages_guard BEFORE UPDATE ON public.walue_pages FOR EACH ROW EXECUTE FUNCTION walue_pages_guard();
CREATE TRIGGER walue_pages_stamp BEFORE INSERT OR UPDATE ON public.walue_pages FOR EACH ROW EXECUTE FUNCTION walue_pages_stamp();

-- Row level security

alter table public.walue_emotes enable row level security;
alter table public.walue_errors enable row level security;
alter table public.walue_files enable row level security;
alter table public.walue_folders enable row level security;
alter table public.walue_friend_group enable row level security;
alter table public.walue_friends enable row level security;
alter table public.walue_group_shares enable row level security;
alter table public.walue_groups enable row level security;
alter table public.walue_lock enable row level security;
alter table public.walue_mcp_clients enable row level security;
alter table public.walue_mcp_codes enable row level security;
alter table public.walue_mcp_tokens enable row level security;
alter table public.walue_pages enable row level security;
alter table public.walue_profile enable row level security;
alter table public.walue_shares enable row level security;
alter table public.walue_tabs enable row level security;
alter table public.walue_upload_stage enable row level security;
alter table public.walue_users enable row level security;

-- Policies

create policy "own emotes: add" on public.walue_emotes as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "own emotes: delete" on public.walue_emotes as PERMISSIVE for DELETE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy "own emotes: read" on public.walue_emotes as PERMISSIVE for SELECT to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy "own emotes: rename" on public.walue_emotes as PERMISSIVE for UPDATE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "report errors" on public.walue_errors as PERMISSIVE for INSERT to anon, authenticated
  with check (((user_id IS NULL) OR (user_id = ( SELECT auth.uid() AS uid))));

create policy own on public.walue_files as PERMISSIVE for ALL to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy own_del on public.walue_folders as PERMISSIVE for DELETE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy own_ins on public.walue_folders as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy own_read on public.walue_folders as PERMISSIVE for SELECT to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND (deleted_at IS NULL)));

create policy own_upd on public.walue_folders as PERMISSIVE for UPDATE to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND (deleted_at IS NULL)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "friends: mine" on public.walue_friends as PERMISSIVE for SELECT to authenticated
  using (((from_id = ( SELECT auth.uid() AS uid)) OR (to_id = ( SELECT auth.uid() AS uid))));

create policy own_del on public.walue_pages as PERMISSIVE for DELETE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy own_ins on public.walue_pages as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy own_read on public.walue_pages as PERMISSIVE for SELECT to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND (deleted_at IS NULL)));

create policy own_upd on public.walue_pages as PERMISSIVE for UPDATE to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND (deleted_at IS NULL)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "pages: shared to edit" on public.walue_pages as PERMISSIVE for UPDATE to authenticated
  using (walue_share_of(walue_pages.*, true))
  with check (walue_share_of(walue_pages.*, true));

create policy "pages: shared with me" on public.walue_pages as PERMISSIVE for SELECT to authenticated
  using (walue_share_of(walue_pages.*, false));

create policy own on public.walue_profile as PERMISSIVE for ALL to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "shares: remove" on public.walue_shares as PERMISSIVE for DELETE to authenticated
  using (((owner_id = ( SELECT auth.uid() AS uid)) OR (to_id = ( SELECT auth.uid() AS uid))));

create policy "shares: see" on public.walue_shares as PERMISSIVE for SELECT to authenticated
  using (((owner_id = ( SELECT auth.uid() AS uid)) OR (to_id = ( SELECT auth.uid() AS uid))));

create policy "own tabs" on public.walue_tabs as PERMISSIVE for ALL to public
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "users: own, friends, requests to me" on public.walue_users as PERMISSIVE for SELECT to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR (EXISTS ( SELECT 1
   FROM walue_friends f
  WHERE (((f.status = 'accepted'::text) AND (((f.from_id = ( SELECT auth.uid() AS uid)) AND (f.to_id = walue_users.user_id)) OR ((f.to_id = ( SELECT auth.uid() AS uid)) AND (f.from_id = walue_users.user_id)))) OR ((f.status = 'pending'::text) AND (f.from_id = walue_users.user_id) AND (f.to_id = ( SELECT auth.uid() AS uid))))))));

create policy "walue avatars add own" on storage.objects as PERMISSIVE for INSERT to authenticated
  with check (((bucket_id = 'walue-avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));

create policy "walue avatars delete own" on storage.objects as PERMISSIVE for DELETE to authenticated
  using (((bucket_id = 'walue-avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));

create policy "walue avatars read" on storage.objects as PERMISSIVE for SELECT to authenticated
  using (((bucket_id = 'walue-avatars'::text) AND walue_can_see_avatar((storage.foldername(name))[1])));

create policy "walue files add own" on storage.objects as PERMISSIVE for INSERT to authenticated
  with check (((bucket_id = 'walue-files'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));

create policy "walue files delete own" on storage.objects as PERMISSIVE for DELETE to authenticated
  using (((bucket_id = 'walue-files'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));

create policy "walue files read own" on storage.objects as PERMISSIVE for SELECT to authenticated
  using (((bucket_id = 'walue-files'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));

-- Function access

grant execute on function public.walue_are_friends(a uuid, b uuid) to authenticated;
grant execute on function public.walue_bin() to authenticated;
grant execute on function public.walue_can_see_avatar(p_owner text) to authenticated;
grant execute on function public.walue_check_pin(p_pin text) to authenticated;
grant execute on function public.walue_friend_add(p_name text) to authenticated;
grant execute on function public.walue_friend_answer(p_from uuid, p_accept boolean) to authenticated;
grant execute on function public.walue_friend_group_set(p_friend uuid, p_group uuid) to authenticated;
grant execute on function public.walue_friend_remove(p_other uuid) to authenticated;
grant execute on function public.walue_friends_list() to authenticated;
grant execute on function public.walue_group_add(p_name text) to authenticated;
grant execute on function public.walue_group_delete(p_id uuid) to authenticated;
grant execute on function public.walue_group_rename(p_id uuid, p_name text) to authenticated;
grant execute on function public.walue_group_shares_of(p_page uuid, p_tab uuid) to authenticated;
grant execute on function public.walue_hidden(p walue_pages, f walue_folders) to anon;
grant execute on function public.walue_hidden(p walue_pages, f walue_folders) to authenticated;
grant execute on function public.walue_kind(m text, n text) to anon;
grant execute on function public.walue_kind(m text, n text) to authenticated;
grant execute on function public.walue_mcp_about(p_token text) to anon;
grant execute on function public.walue_mcp_about(p_token text) to authenticated;
grant execute on function public.walue_mcp_add(p_token text, p_folder text, p_tab text, p_title text, p_body text, p_date date) to anon;
grant execute on function public.walue_mcp_add(p_token text, p_folder text, p_tab text, p_title text, p_body text, p_date date) to authenticated;
grant execute on function public.walue_mcp_append(p_token text, p_id uuid, p_text text) to anon;
grant execute on function public.walue_mcp_append(p_token text, p_id uuid, p_text text) to authenticated;
grant execute on function public.walue_mcp_check(p_token text) to anon;
grant execute on function public.walue_mcp_check(p_token text) to authenticated;
grant execute on function public.walue_mcp_client(p_id text) to anon;
grant execute on function public.walue_mcp_client(p_id text) to authenticated;
grant execute on function public.walue_mcp_exchange(p_code text, p_verifier text, p_client text, p_redirect text) to anon;
grant execute on function public.walue_mcp_exchange(p_code text, p_verifier text, p_client text, p_redirect text) to authenticated;
grant execute on function public.walue_mcp_folders(p_token text) to anon;
grant execute on function public.walue_mcp_folders(p_token text) to authenticated;
grant execute on function public.walue_mcp_issue_code(p_client text, p_redirect text, p_challenge text, p_scope text) to authenticated;
grant execute on function public.walue_mcp_read(p_token text, p_ids uuid[]) to anon;
grant execute on function public.walue_mcp_read(p_token text, p_ids uuid[]) to authenticated;
grant execute on function public.walue_mcp_refresh(p_refresh text, p_client text) to anon;
grant execute on function public.walue_mcp_refresh(p_refresh text, p_client text) to authenticated;
grant execute on function public.walue_mcp_register(p_name text, p_uris text[]) to anon;
grant execute on function public.walue_mcp_register(p_name text, p_uris text[]) to authenticated;
grant execute on function public.walue_mcp_search(p_token text, p_query text, p_folder text, p_from date, p_to date, p_limit integer, p_full boolean) to anon;
grant execute on function public.walue_mcp_search(p_token text, p_query text, p_folder text, p_from date, p_to date, p_limit integer, p_full boolean) to authenticated;
grant execute on function public.walue_pages_guard() to anon;
grant execute on function public.walue_pages_guard() to authenticated;
grant execute on function public.walue_pages_stamp() to anon;
grant execute on function public.walue_pages_stamp() to authenticated;
grant execute on function public.walue_pin_status() to authenticated;
grant execute on function public.walue_profile_set(p_name text, p_bio text, p_color text, p_avatar text) to authenticated;
grant execute on function public.walue_purge(p_kind text, p_id uuid) to authenticated;
grant execute on function public.walue_reset_pin(p_new text) to authenticated;
grant execute on function public.walue_restore(p_kind text, p_id uuid) to authenticated;
grant execute on function public.walue_set_key(p_pin text, p_wrap text, p_salt text, p_id text, p_iter integer) to authenticated;
grant execute on function public.walue_set_pin(p_new text, p_old text, p_wrap text, p_salt text, p_iter integer) to authenticated;
grant execute on function public.walue_set_username(p_name text) to authenticated;
grant execute on function public.walue_share_of(p walue_pages, need_edit boolean) to authenticated;
grant execute on function public.walue_share_set(p_page uuid, p_tab uuid, p_people json, p_groups json) to authenticated;
grant execute on function public.walue_shared_with_me() to authenticated;
grant execute on function public.walue_shares_of(p_page uuid, p_tab uuid) to authenticated;
grant execute on function public.walue_shares_seen(p_ids uuid[]) to authenticated;
grant execute on function public.walue_trash_folder(p_id uuid) to authenticated;
grant execute on function public.walue_trash_page(p_id uuid) to authenticated;
grant execute on function public.walue_username_free(p_name text) to authenticated;

-- Storage buckets

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('walue-files', 'walue-files', f, 26214400, NULL);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('walue-avatars', 'walue-avatars', f, 1048576, '{image/webp,image/jpeg,image/png}');
