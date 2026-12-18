import { strict as assert } from "node:assert";
import { carryoverReason } from "./carryover.ts";

const box = { awayTeam: { id: 12, abbrev: "CAR", score: 0 } };
const feed = { plays: [{ typeDescKey: "period-end" }] };

Deno.test("only incomplete drafts carry over on the first Carolina goal", () => {
  assert.equal(carryoverReason(4, "Player", "LIVE", feed, box), "");
  assert.equal(carryoverReason(2, "", "LIVE", feed, box), "");
  assert.equal(carryoverReason(3, "Player", "LIVE", feed, box), "first-goal-before-complete-picks");
});

Deno.test("scoreless carryover waits for final and preserves complete drafts", () => {
  assert.equal(carryoverReason(0, "", "FINAL", feed, box), "scoreless-incomplete-draft");
  assert.equal(carryoverReason(4, "", "OFF", feed, box), "");
  assert.equal(carryoverReason(3, "", "OFF", {}, box), "");
  const goal = { typeDescKey: "goal", details: { eventOwnerTeamId: 12 } };
  const shootout = { ...goal, periodDescriptor: { periodType: "SO" } };
  const win = { homeTeam: { ...box.awayTeam, score: 1 }, periodDescriptor: shootout.periodDescriptor };
  assert.equal(carryoverReason(3, "", "OFF", { plays: [shootout] }, win), "scoreless-incomplete-draft");
  assert.equal(carryoverReason(3, "", "OFF", { plays: [goal] }, win), "");
});
