import { strict as assert } from "node:assert";
import { gameRoster, resolveName, resolvePicks } from "./player-identity.ts";

Deno.test("full names take priority regardless of roster order", () => {
  const players = ["Eric Staal", "Jordan Staal"];
  for (const pool of [players, [...players].reverse()]) {
    assert.equal(resolveName("Jordan Staal", pool), "Jordan Staal");
    assert.equal(resolveName("Staal, Jordan", pool), "Jordan Staal");
    assert.equal(resolveName("J. Staal", pool), "Jordan Staal");
    assert.equal(resolveName("Marc Staal", pool), "");
    assert.equal(resolveName("Staal", pool), "");
    assert.equal(resolveName("J. Staal", [...pool, "James Staal"]), "");
  }
});

Deno.test("display spelling is preserved", () => {
  for (const [input, name] of [
    ["Juuso Valimaki", "Juuso Välimäki"],
    ["  FELIX Unger Sorum ", "Felix Unger Sörum"],
    ["Charles Alexis Legault", "Charles-Alexis Legault"],
    ["K'Andre Miller", "K’Andre Miller"],
    ["Aho", "Sebastian Aho"],
    ["S. Aho", "Sebastian Aho"],
  ]) assert.equal(resolveName(input, [name]), name);
});

Deno.test("unresolved picks are isolated without blocking teammates", () => {
  const lineup = ["Jordan Staal", "Sebastian Aho"];
  const active = [...lineup, "Eric Staal"];
  const picks = ["Eric Staal", "Staal", "S. Aho", "Unknown Player"];
  const result = resolvePicks(picks.map((player_name) => ({ player_name })), lineup, active);
  assert.deepEqual([...result.values()], ["", "", "Sebastian Aho", ""]);
  const duplicate = resolvePicks([
    { player_name: "J. Staal" }, { player_name: "Jordan Staal" },
  ], lineup, active);
  assert.deepEqual([...duplicate.values()], ["", ""]);
});

Deno.test("non-scoring teammates count for ambiguity, opponents do not", () => {
  const spot = (playerId: number, teamId: number, first: string) => ({
    playerId, teamId, firstName: { default: first }, lastName: { default: "Staal" },
  });
  const game = {
    awayTeam: { id: 12, abbrev: "CAR" },
    rosterSpots: [spot(1, 12, "Jordan"), spot(2, 5, "Eric")],
  };
  assert.equal(gameRoster(game).size, 1);
  game.rosterSpots.push(spot(3, 12, "Marc"));
  assert.equal(resolveName("Staal", [...gameRoster(game).values()]), "");
  game.rosterSpots.push(spot(4, 12, "Jordan"));
  assert.equal(resolveName("Jordan Staal", [...gameRoster(game).values()]), "");
  assert.equal(gameRoster({}).size, 0);
});
