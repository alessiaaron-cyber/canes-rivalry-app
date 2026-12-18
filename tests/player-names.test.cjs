const assert = require('node:assert/strict');
const test = require('node:test');
global.window = global;
require('../js/shared/player-names.js');
require('../js/shared/scoring.js');
require('../js/gameday/gameday-data-service.js');
const { same, duplicates } = CR.playerNames;
const roster = ['Jordan Staal', 'Eric Staal', 'Sebastian Aho'].map(name => ({ name }));

test('normalized variants and unambiguous short names', () => {
  for (const [a, b] of [
    ['Juuso Välimäki', 'Valimaki, Juuso'],
    ['K’Andre Miller', "K'Andre Miller"],
    ['Charles-Alexis Legault', 'Charles Alexis Legault'],
    ['Felix Unger Sörum', 'Unger Sorum, Felix'],
    ['S. Aho', 'Sebastian Aho'],
    ['Aho', 'Sebastian Aho']
  ]) assert(same(a, b, roster) && same(b, a, roster));
  assert(!same('Staal', 'Jordan Staal', roster));
  assert(!same('J. Staal', 'Jordan Staal', [...roster, 'James Staal']));
  assert(!same('Eric Staal', 'Jordan Staal', roster));
  assert(!same('', '', roster));
  assert(duplicates(['Aho, Sebastian', 'Sebastian Aho'], roster));
  assert(!duplicates(['', '', 'Jordan Staal', 'Eric Staal'], roster));
});

test('Game Day preserves stored scores and uses matched first goals for fallback', () => {
  const profiles = [{ id: '1', profileKey: 'a' }];
  const pick = { player_name: 'Sebastian Aho', goals: 1, owner_user_id: '1' };
  const state = CR.gameDayDataService.normalizeGameDayState({
    game: { id: 1, first_goal_scorer: 'S. Aho' }, profiles, roster,
    picks: [pick, { ...pick, points: 0 }, { ...pick, goals: 0 }]
  });
  assert.deepEqual(state.live.users.a.map(p => [p.firstGoal, p.points]),
    [[true, 3], [true, 0], [false, 0]]);
});

test('History editor awards the bonus only for an unambiguous initial', (t) => {
  require('../js/history/history-model.js');
  require('../js/history/history-events.js');
  const listeners = {};
  const root = { dataset: {}, addEventListener(type, fn) { listeners[type] = fn; } };
  const previous = global.document;
  t.after(() => { global.document = previous; delete CR.historyData; });
  global.document = { querySelector: () => root };
  CR.historyEvents.bindHistoryEvents();

  const points = {};
  const card = { querySelector: selector => ({
    '[data-history-goals="1"]': { value: '2' },
    '[data-history-assists="1"]': { value: '2' },
    '[data-history-pick-name="1"]': { value: 'Jackson Blake' },
    '[data-history-pick-points="1"]': points
  })[selector] };
  const form = { dataset: { historyGameId: '33' }, querySelector: selector => ({
    '[data-history-first-goal="1"]': target,
    '[data-history-side="first"]': { querySelectorAll: () => [card] }
  })[selector] };
  const target = { value: 'J. Blake', closest: () => form, matches: () => true };
  const players = [{ id: 1, name: 'Jackson Blake' }];
  CR.historyData = CR.historyModel.build({ players });
  listeners.input({ target });
  assert.equal(points.textContent, '7 pts');
  players.push({ id: 2, name: 'James Blake' });
  CR.historyData = CR.historyModel.build({ players });
  listeners.input({ target });
  assert.equal(points.textContent, '6 pts');
  target.value = 'Blake, Jackson';
  listeners.input({ target });
  assert.equal(points.textContent, '7 pts');
});
