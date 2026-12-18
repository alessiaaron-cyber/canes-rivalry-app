// Keep display spelling intact. Only comparison keys lose accents and punctuation.
function words(name: string) {
  return name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/['’‘.]/g, "").replace(/[\s,\p{Pd}]+/gu, " ").trim();
}

export function nameKey(name: string) {
  return words(name).replaceAll(" ", "");
}

export function resolveName(input: string, candidates: string[], allowShort = true) {
  const query = words(input);
  if (!query) return "";
  const unique = (matches: string[]) => matches.length === 1 ? matches[0] : "";
  const exact = candidates.filter((name) => name === input.trim());
  if (exact.length) return unique(exact);
  const full = candidates.filter((name) => nameKey(name) === nameKey(input));
  if (full.length) return unique(full);

  const reversed = candidates.filter((name) => {
    const tokens = words(name).split(" ");
    return tokens.slice(1).some((_, i) =>
      [...tokens.slice(i + 1), ...tokens.slice(0, i + 1)].join(" ") === query
    );
  });
  if (reversed.length || !allowShort) return unique(reversed);

  const parts = query.split(" ");
  return unique(candidates.filter((name) => {
    const [first, ...rest] = words(name).split(" ");
    const surname = rest.join(" ");
    if (!surname) return false;
    return query === surname ||
      (parts[0] === first[0] && parts.slice(1).join(" ") === surname);
  }));
}

export function rosterNamesById(pbp: any) {
  const names = new Map<number, string>();
  for (const spot of pbp?.rosterSpots || []) {
    const first = spot.firstName?.default;
    const last = spot.lastName?.default;
    if (spot.playerId && first && last) names.set(Number(spot.playerId), `${first} ${last}`);
  }
  return names;
}

export function gameRoster(pbp: any, names = rosterNamesById(pbp)) {
  const team = [pbp.homeTeam, pbp.awayTeam].find((t) => t?.abbrev === "CAR");
  const roster = new Map<number, string>();
  for (const spot of pbp.rosterSpots || []) {
    if (!team?.id || spot.teamId !== team.id) continue;
    const id = Number(spot.playerId);
    const name = names.get(id);
    if (name) roster.set(id, name);
  }
  return roster;
}

export function resolvePicks(rows: { player_name: string }[], lineup: string[], active: string[]) {
  // Include non-scorers and scratched teammates when testing shorthand.
  const pool = [...lineup, ...active.filter((name) => !resolveName(name, lineup, false))];
  const resolved = new Map<string, string>();
  for (const row of rows) {
    const pick = String(row.player_name || "").trim();
    if (!pick) continue;
    const player = resolveName(pick, pool);
    resolved.set(pick, lineup.includes(player) ? player : "");
  }
  // Two different labels for the same player must not earn duplicate credit.
  const seen = new Map<string, string>();
  for (const [pick, player] of resolved) {
    if (!player) continue;
    const previous = seen.get(player);
    if (!previous) seen.set(player, pick);
    else {
      resolved.set(previous, "");
      resolved.set(pick, "");
    }
  }
  return resolved;
}
