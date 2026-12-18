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
