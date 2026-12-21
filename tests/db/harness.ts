import { readdirSync, readFileSync } from 'node:fs'
import { PGlite, type Transaction } from '@electric-sql/pglite'

const folder = new URL('../../supabase/migrations/', import.meta.url)
const migrations = readdirSync(folder).sort().map(name => readFileSync(new URL(name, folder), 'utf8'))

// The parts of a Supabase project the migration relies on.
const supabaseStubs = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), is_anonymous boolean not null default false);
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`

let template: Promise<PGlite> | undefined

/** A fresh database with every migration applied. Copies one prepared database, which is much faster. */
export async function createDb(): Promise<PGlite> {
  template ??= (async () => {
    const db = await PGlite.create()
    await db.exec(supabaseStubs)
    for (const migration of migrations) await db.exec(migration)
    return db
  })()
  return (await (await template).clone()) as PGlite
}

export type TestUser = { id: string; isGuest: boolean }

export async function addUser(db: PGlite, { isGuest }: { isGuest: boolean }): Promise<TestUser> {
  const { rows } = await db.query<{ id: string }>(
    'insert into auth.users (is_anonymous) values ($1) returning id', [isGuest])
  return { id: rows[0].id, isGuest }
}

export function asUser<T>(db: PGlite, user: TestUser, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async tx => {
    const claims = JSON.stringify({ sub: user.id, role: 'authenticated', is_anonymous: user.isGuest })
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [claims])
    await tx.exec('set local role authenticated')
    return fn(tx)
  })
}
