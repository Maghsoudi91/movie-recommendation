// Hybrid Movie Recommendation Engine
// Pipeline: Hard Filter -> Normalized Multi-Dimensional Match Scoring ->
//           Negative Preference Penalty -> MMR Diversity Re-Ranking -> Explainable Reasons

import { MATCH_WEIGHTS, DIVERSITY_CONFIG } from './config.js';
import { extractMovieDNA } from './dna.js';

export function passesHardConstraints(dna, profile, sessionMood = null) {
  const c = profile.constraints || {};
  // Exclude watched & explicitly disliked movies from new recommendations
  if (profile.watchedMovies?.includes(dna.id)) return false;
  if (profile.dislikedMovies?.includes(dna.id)) return false;

  // Hard excluded genres
  for (const g of dna.genres) {
    if (profile.dislikedGenres?.[g]?.preference <= -0.6) return false;
  }

  // Minimum year applies ONLY to recommendations (not past watched history!)
  if (c.minimumYear && dna.year > 0 && dna.year < c.minimumYear) return false;

  // Runtime union ranges
  if (Array.isArray(c.runtimeRanges) && c.runtimeRanges.length) {
    if (dna.runtime > 0 && !c.runtimeRanges.some(([lo, hi]) => dna.runtime >= lo && dna.runtime <= hi)) {
      return false;
    }
  } else {
    if (c.minimumRuntime != null && dna.runtime > 0 && dna.runtime < c.minimumRuntime) return false;
    if (c.maximumRuntime != null && dna.runtime > 0 && dna.runtime > c.maximumRuntime) return false;
  }

  // Minimum IMDb rating (null = story quality > rating)
  if (c.minimumIMDbRating != null && dna.rating > 0 && dna.rating < c.minimumIMDbRating) return false;

  // Session-only max runtime for Tonight Mode
  if (sessionMood?.maxRuntime && dna.runtime > sessionMood.maxRuntime) return false;

  return true;
}

function scoreBucket(keys, bucket) {
  if (!keys.length || !bucket) return null;
  let sum = 0;
  let hits = 0;
  for (const k of keys) {
    const entry = bucket[k];
    if (entry && entry.confidence > 0) {
      sum += entry.preference * (0.5 + 0.5 * entry.confidence);
      hits++;
    }
  }
  if (!hits) return null;
  // Map [-1, +1] -> [0, 1]
  return Math.max(0, Math.min(1, 0.5 + (sum / hits) * 0.5));
}

export function scoreMovie(dna, profile, sessionMood = null) {
  const comps = {
    story: scoreBucket(dna.stories, profile.storyThemes),
    character: scoreBucket(dna.characters, profile.characterArchetypes),
    emotion: scoreBucket(dna.emotions, profile.emotionalDrivers),
    genre: scoreBucket(dna.genres, profile.preferredGenres),
    atmosphere: scoreBucket(dna.atmospheres, profile.atmosphere),
    pacing: profile.pacing?.[dna.pacing]?.confidence > 0 ? Math.max(0, Math.min(1, 0.5 + profile.pacing[dna.pacing].preference * 0.5)) : null,
    quality: dna.rating > 0 ? Math.min(1, (dna.rating / 10) * 0.8 + Math.min(0.2, Math.log10(dna.votes + 1) / 35)) : null,
    context: sessionMood?.genres?.length
      ? (dna.genres.some(g => sessionMood.genres.includes(g)) ? 0.9 : 0.25)
      : null,
  };

  // Normalize weights across known dimensions only (unknown != disliked!)
  let totalW = 0;
  let weighted = 0;
  for (const [k, val] of Object.entries(comps)) {
    if (val === null) continue;
    const w = MATCH_WEIGHTS[k] || 0;
    weighted += val * w;
    totalW += w;
  }

  let base = totalW > 0 ? weighted / totalW : 0.5;

  // Negative preference penalty (story/character/pacing/genre)
  let penalty = 0;
  for (const g of dna.genres) {
    const d = profile.dislikedGenres?.[g];
    if (d && d.preference < 0) penalty += Math.abs(d.preference) * 0.18;
  }
  if (profile.pacing?.[dna.pacing]?.preference < -0.2) {
    penalty += Math.abs(profile.pacing[dna.pacing].preference) * 0.15;
  }

  const finalScore = Math.max(0, Math.min(100, Math.round((base - penalty) * 100)));

  // Confidence reflects how many preference dimensions actually had evidence
  const knownCount = Object.values(comps).filter(v => v !== null).length;
  const confidence = Number(Math.min(1, knownCount / 6).toFixed(2));

  return {
    score: finalScore,
    confidence,
    components: comps,
    penalty: Number(penalty.toFixed(3)),
  };
}

export function explainRecommendation(dna, profile, scored) {
  const matched = [];
  for (const s of dna.stories) if (profile.storyThemes?.[s]?.preference > 0.15) matched.push(s);
  for (const c of dna.characters) if (profile.characterArchetypes?.[c]?.preference > 0.15) matched.push(c);
  for (const g of dna.genres) if (profile.preferredGenres?.[g]?.preference > 0.15) matched.push(g);

  const reason = matched.length
    ? `چون با سلیقه تو در ${matched.slice(0, 3).join('، ')} هم‌خوانی دارد.`
    : 'بر اساس کیفیت امتیاز مخاطبان و تنوع انتخاب‌ها پیشنهاد شده است.';

  const warnings = [];
  if (dna.pacing === 'slow' && profile.pacing?.slow?.preference < -0.2) {
    warnings.push('ممکن است ریتم آن کمی کند باشد.');
  }
  if (scored.confidence < 0.45) {
    warnings.push('اطلاعات تطابق برای این فیلم هنوز محدود است.');
  }
  return { reason, warnings };
}

export function recommend(movies, profile, opts = {}) {
  const limit = opts.limit || 10;
  const sessionMood = opts.mood || profile.temporaryMood || null;
  const seenIds = new Set();
  const candidates = [];

  for (const m of movies) {
    if (!m || seenIds.has(m[0])) continue;
    seenIds.add(m[0]);
    const dna = extractMovieDNA(m);
    if (!passesHardConstraints(dna, profile, sessionMood)) continue;
    const scored = scoreMovie(dna, profile, sessionMood);
    candidates.push({ tuple: m, dna, ...scored });
    if (candidates.length >= Math.max(DIVERSITY_CONFIG.candidatePoolSize * 2, limit * 12)) break;
  }

  candidates.sort((a, b) => b.score - a.score || b.dna.votes - a.dna.votes);

  // Diversity re-ranking (avoid repeating same director or primary genre excessively)
  const chosen = [];
  const dirCount = {};
  const genreCount = {};
  for (const item of candidates) {
    if (chosen.length >= limit) break;
    const d = item.dna.director;
    const pg = item.dna.genres[0] || '';
    if (d && (dirCount[d] || 0) >= DIVERSITY_CONFIG.maxSameDirector) continue;
    if (pg && (genreCount[pg] || 0) >= DIVERSITY_CONFIG.maxSamePrimaryGenre) continue;
    const exp = explainRecommendation(item.dna, profile, item);
    chosen.push({ ...item, ...exp });
    if (d) dirCount[d] = (dirCount[d] || 0) + 1;
    if (pg) genreCount[pg] = (genreCount[pg] || 0) + 1;
  }

  return chosen;
}

export function tonightPicks(movies, profile, sessionMood = {}) {
  const picks = recommend(movies, profile, { limit: 3, mood: sessionMood });
  return {
    primary: picks[0] || null,
    alternatives: picks.slice(1, 3),
  };
}
