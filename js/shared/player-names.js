window.CR = window.CR || {};

(() => {
  // Keep display names unchanged. Short forms require a unique roster match.
  function words(name) {
    return String(name || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
      .replace(/['’‘.]/g, '').replace(/[\s,\p{Pd}]+/gu, ' ').trim();
  }

  function fullMatch(a, b) {
    if (!a || !b) return false;
    if (a.replaceAll(' ', '') === b.replaceAll(' ', '')) return true;
    const tokens = b.split(' ');
    return tokens.slice(1).some((_, i) =>
      [...tokens.slice(i + 1), ...tokens.slice(0, i + 1)].join(' ') === a);
  }

  function resolve(value, roster) {
    const query = words(value);
    if (!query) return '';
    const names = roster.map((item) => words(item?.name || item)).filter(Boolean);
    const exact = names.filter((name) => fullMatch(query, name));
    if (exact.length) return exact.length === 1 ? exact[0] : '';
    const possible = names.filter((name) => {
      const [first, ...rest] = name.split(' ');
      const surname = rest.join(' ');
      return surname && (query === surname || query === first[0] + ' ' + surname);
    });
    return possible.length === 1 ? possible[0] : '';
  }

  function same(a, b, roster = []) {
    if (fullMatch(words(a), words(b))) return true;
    const left = resolve(a, roster);
    return Boolean(left && left === resolve(b, roster));
  }

  function duplicates(names, roster) {
    return names.some((name, i) => names.slice(0, i).some((other) => same(name, other, roster)));
  }

  window.CR.playerNames = { same, duplicates };
})();
