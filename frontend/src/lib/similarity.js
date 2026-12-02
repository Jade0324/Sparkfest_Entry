// Client-side match for story words (mirrors backend Scoring.similarity, lenient).

export function normalize(s) {
  return (s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

const ratio = (a, b) => (a || b ? 1 - levenshtein(a, b) / Math.max(a.length, b.length) : 1);

/** 0–100: how close what was heard is to the target (best single word for one-word targets). */
export function similarity(heard, target) {
  const h = normalize(heard);
  const t = normalize(target);
  if (!h || !t) return 0;
  let best = ratio(h, t);
  if (!t.includes(' ')) h.split(' ').forEach((w) => (best = Math.max(best, ratio(w, t))));
  return Math.round(best * 100);
}
