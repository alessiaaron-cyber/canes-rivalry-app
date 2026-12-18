export function carryoverReason(pickedCount: number, firstGoal: string, state: string, pbp: any, box: any) {
  if (pickedCount >= 4) return "";
  if (firstGoal) return "first-goal-before-complete-picks";
  if (state !== "FINAL" && state !== "OFF") return "";
  // Do not infer a shutout from a missing scorer or incomplete play feed.
  const car = [box?.homeTeam, box?.awayTeam].find((team) => team?.abbrev === "CAR");
  const shootout = box?.periodDescriptor?.periodType === "SO" ||
    pbp?.periodDescriptor?.periodType === "SO";
  if (!car?.id || !pbp?.plays?.length || !(car.score === 0 || (shootout && car.score === 1))) return "";
  const scored = pbp.plays.some((play: any) => play?.periodDescriptor?.periodType !== "SO" &&
    play?.details?.eventOwnerTeamId === car.id &&
    (play.typeDescKey === "goal" || play.typeCode === 505));
  return scored ? "" : "scoreless-incomplete-draft";
}
