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
