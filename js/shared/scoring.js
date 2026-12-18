window.CR = window.CR || {};

(() => {
  function numeric(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function profile(rules, gameType) {
    const key = String(gameType).toLowerCase().includes('playoff') ? 'playoffs' : 'regular';
    const row = rules?.[key] || {};
    return {
      goal: numeric(row.goal, 2),
      assist: numeric(row.assist, 1),
      firstGoal: numeric(row.first_goal_bonus, 1)
    };
  }

  function pointsFor(pick, scoring = profile()) {
    const stored = pick.points;
    if (typeof stored === 'number' || (typeof stored === 'string' && stored.trim())) {
      const value = Number(stored);
      if (Number.isFinite(value)) return value;
    }
    const goals = numeric(pick.goals, 0);
    return goals * scoring.goal + numeric(pick.assists, 0) * scoring.assist
      + (pick.firstGoal && goals > 0 ? scoring.firstGoal : 0);
  }

  window.CR.scoring = { profile, pointsFor };
})();
