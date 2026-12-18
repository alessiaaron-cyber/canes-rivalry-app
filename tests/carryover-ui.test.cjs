const assert = require('node:assert/strict');
const test = require('node:test');
global.window = global;
require('../js/manage/manage-render-utils.js');
require('../js/manage/render/manage-schedule-render.js');
require('../js/history/history-render.js');

test('History shows carryover only on games with filled carryover picks', () => {
  CR.historyRawPicks = [
    { game_id: 1, is_carry_forward: true, player_name: 'Test' },
    { game_id: 2, is_carry_forward: false, player_name: 'Test' },
    { game_id: 3, is_carry_forward: true, player_name: '' }
  ];
  const html = CR.historyRender.renderAllGames({ gameLog: ['1', '2', '3'].map(id => ({ id })) });
  assert.equal(html.match(/↻ Carryover/g)?.length, 1);
  assert.match(html, /Regular<\/span><span class="cr-pill cr-carryover">↻ Carryover/);
  assert(!html.split('history-game-2"')[1].includes('Carryover'));
});

test('Schedule distinguishes assigned priority from a fresh draft', () => {
  const schedule = [true, false].map((usedCarryForward, id) => ({
    id, firstPicker: 'Test', status: 'Final', type: 'Regular', locked: true, usedCarryForward
  }));
  const html = CR.manageRenderModules.schedule.renderScheduleView({ manageDataLoaded: true, schedule });
  assert.equal(html.match(/↻ Carryover/g)?.length, 1);
  assert.match(html, /cr-action-title-badged">[^<]+<span class="cr-pill cr-carryover">↻ Carryover<\/span><\/strong>/);
  assert(html.includes("Protected\u00a0final"));
  assert(html.includes('Test assigned first'));
  assert(html.includes('Test picks first'));
});

test('History uses saved priority for regular and playoff games and skips unknown IDs', () => {
  CR.historyRawPicks = [{ game_id: 25, is_carry_forward: true, player_name: 'Test' }];
  const users = [{ id: 'one', displayName: 'Player One' }, { id: 'two', displayName: 'Player Two' }];
  const gameLog = [
    { id: 24, date: '2026-11-22', firstPickerUserId: 'one' },
    { id: 25, date: '2026-11-25', first_picker_user_id: 'two', playoff: true },
    { id: 26, date: '2026-11-28', firstPickerUserId: 'unknown' },
    { id: 27, date: '2026-11-30' }
  ];
  const html = CR.historyRender.renderAllGames({ users, gameLog });
  assert.deepEqual([...html.matchAll(/class="history-log-subtitle">([^<]*)/g)].map(match => match[1]), [
    '2026-11-22 · Player One picked first',
    '2026-11-25 · Player Two assigned first',
    '2026-11-28',
    '2026-11-30'
  ]);
});

test('Game Day uses generic labels until profile keys are available', (t) => {
  require('../js/gameday/gameday-model.js');
  const original = CR.identity;
  t.after(() => { CR.identity = original; });
  CR.identity = { getUsers: () => [] };
  assert.deepEqual(CR.gameDayModel.ownerKeys(), ['Player 1', 'Player 2']);
  CR.identity.getUsers = () => [null, { displayName: 'Blue' }];
  assert.deepEqual(CR.gameDayModel.ownerKeys(), ['Player 1', 'Blue']);
  CR.identity.getUsers = () => [{ legacyOwner: 'Red' }, { displayName: 'Blue' }];
  assert.deepEqual(CR.gameDayModel.draftOrder, ['Red', 'Blue', 'Red', 'Blue']);
});
