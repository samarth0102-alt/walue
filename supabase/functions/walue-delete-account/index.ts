import { createClient } from 'npm:@supabase/supabase-js@2';

// Deletes the signed-in user's Walue account: their uploaded files first (attachments, media, profile photos), then their login.
// Every Walue table row (folders, tabs, pages, attachments, About me, PIN, Claude connections, Muffled library)
// is removed by the database's ON DELETE CASCADE from auth.users.
// Auth: the caller's own Walue session (Authorization: Bearer <access token>). Nobody can delete someone else.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const BUCKETS = ['walue-files', 'media', 'walue-avatars'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jwt) return json({ error: 'signed_out' }, 401);
  let body: { confirm?: string } = {};
  try { body = await req.json(); } catch { /* empty */ }
  if (body.confirm !== 'DELETE') return json({ error: 'not_confirmed' }, 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: who, error: whoErr } = await admin.auth.getUser(jwt);
  const user = who?.user;
  if (whoErr || !user) return json({ error: 'signed_out' }, 401);

  // Safety: the account that owns the personal dashboard can't be deleted from inside Walue.
  const { data: dash } = await admin.from('dashboards').select('user_id').eq('user_id', user.id).maybeSingle();
  if (dash) return json({ error: 'owner_account' }, 403);

  // 1. Files: everything under the user's own folder in each bucket.
  let removed = 0;
  async function listAll(bucket: string, prefix: string, depth: number): Promise<string[]> {
    const out: string[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000, offset });
      if (error) throw new Error('list_failed');
      for (const it of data || []) {
        const path = `${prefix}/${it.name}`;
        if (it.id === null) { if (depth < 5) out.push(...await listAll(bucket, path, depth + 1)); }
        else out.push(path);
      }
      if (!data || data.length < 1000) break;
    }
    return out;
  }
  try {
    for (const bucket of BUCKETS) {
      const paths = await listAll(bucket, user.id, 1);
      for (let i = 0; i < paths.length; i += 100) {
        const { error } = await admin.storage.from(bucket).remove(paths.slice(i, i + 100));
        if (error) throw new Error('remove_failed');
        removed += Math.min(100, paths.length - i);
      }
    }
  } catch (e) {
    return json({ error: 'files_failed', detail: String((e as Error).message) }, 500);
  }

  // 2. The login itself; the database removes all of the user's rows with it.
  const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
  if (delErr) return json({ error: 'delete_failed' }, 500);

  return json({ ok: true, files: removed });
});

