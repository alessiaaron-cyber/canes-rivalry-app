const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { stripTypeScriptTypes } = require('node:module');
const vm = require('node:vm');

// Execute the actual handler with synthetic rows, a fixed clock and no network.
const source = readFileSync(require.resolve('../supabase/functions/auto-sync-current-game/index.ts'), 'utf8');
const script = new vm.Script(stripTypeScriptTypes(source.replace(/^import .*$/gm, '')));
const minute = 60_000;
const start = Date.parse('2026-10-10T19:00:00Z');

async function tick(offset, state, gap = 1, options = {}) {
  const now = start + offset * minute;
  const game = {
    id: 1, nhl_game_id: '123', nhl_game_state: state,
    game_start_time: new Date(start).toISOString(),
    last_synced_at: new Date(now - gap * minute).toISOString(),
    ...options.game,
  };
  const calls = [], writes = [];
  let handler, filter;
  const db = {
    from(table) {
      const data = {
        games: game, seasons: { id: 1 }, picks: Array(4).fill({ player_name: 'Test' }),
        players: [], user_profiles: [1, 2].map(id => ({ id, rivalry_slot: id })),
      }[table];
      assert.ok(data, table);
      return {
        update(patch) { writes.push({ table, patch }); return this; },
        data, select() { return this; }, eq() { return this; }, neq() { return this; },
        or(value) { filter = value; return this; }, order() { return this; },
        limit() { return this; }, single() { return this; }, maybeSingle() { return this; },
      };
    },
  };
  script.runInNewContext({
    ...require('../supabase/functions/_shared/player-identity.ts'),
    ...require('../supabase/functions/_shared/carryover.ts'),
    Deno: { env: { get: () => 'test' }, serve: fn => { handler = fn; } },
    createClient: () => db, webpush: { setVapidDetails() {} },
    Date: class extends Date { static now() { return now; } },
    Response, AbortSignal, console: { warn() {}, info() {}, error() {} },
    fetch: async (url, { signal }) => {
      calls.push({ url, signal });
      if (options.healthy) return Response.json({ gameState: 'LIVE', plays: [] });
      return new Response('', { status: 503 });
    },
  });
  const response = await handler({ headers: { get: () => options.secret ?? 'test' } });
  return { calls, writes, filter, status: response.status, body: await response.json() };
}

test('cron authentication and reminder-only intervals stay ahead of polling', async () => {
  const denied = await tick(0, 'LIVE', 1, { secret: 'wrong' });
  assert.equal(denied.status, 401);
  assert.equal(denied.calls.length, 0);
  assert.equal((await tick(-60, 'PRE')).calls.length, 0);
});

test('pregame uses ten paired polls and live overtime keeps minute cadence', async () => {
  const slots = [];
  for (let i = -30; i < 0; i++) {
    if ((await tick(i, 'PRE', i <= -5 ? 5 : 1)).calls.length) slots.push(i);
  }
  assert.deepEqual(slots, [-30, -25, -20, -15, -10, -5, -4, -3, -2, -1]);
  for (const i of [0, 1, 271, 272, 719]) {
    assert.equal((await tick(i, 'LIVE')).calls.length, 2);
  }
});

test('stale games expire before selection and cannot force indefinite requests', async () => {
  for (const state of ['LIVE', 'CRIT', 'FINAL', 'OFF']) {
    const result = await tick(720, state);
    assert.equal(result.calls.length, 0);
    assert.equal(result.filter, 'game_start_time.gt.2026-10-10T19:00:00.000Z,and(game_start_time.is.null,game_date.gte.2026-10-11)');
    assert.equal((await tick(-60, state)).calls.length, 0);
  }
  assert.equal((await tick(0, 'LIVE', 1, { game: { game_start_time: null } })).calls.length, 0);
});

test('failed fetches are bounded and stale sync times slow retries across cold starts', async () => {
  const result = await tick(1, 'LIVE');
  assert.equal(result.status, 500);
  assert.equal(result.writes.length, 0);
  assert.match(result.body.error, /503/);
  assert.deepEqual(result.calls.map(c => c.url.split('/').pop()), ['play-by-play', 'boxscore']);
  assert.ok(result.calls.every(c => c.signal instanceof AbortSignal));
  for (const [offset, gap, count] of [[4,4,0], [6,6,2], [18,18,0], [20,20,2], [21,1,2]]) {
    assert.equal((await tick(offset, 'LIVE', gap)).calls.length, count);
  }
});

test('finalization retries slow down while an unfinalized game is eligible', async () => {
  for (const state of ['FINAL', 'OFF']) {
    assert.equal((await tick(151, state)).calls.length, 0);
    assert.equal((await tick(155, state)).calls.length, 2);
  }
});

test('a healthy retry records a fresh sync without changing saved scores', async () => {
  const result = await tick(20, 'LIVE', 20, { healthy: true });
  assert.equal(result.status, 200, result.body.error);
  assert.equal(result.body.changed, false);
  assert.deepEqual(result.writes.map(w => w.table), ['games']);
  assert.ok(result.writes[0].patch.last_synced_at);
});
