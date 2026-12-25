// Continuous Feedback Learning Engine
// Explicit feedback takes priority over implicit signals.
// Negative feedback is targeted to the stated reason so disliking one slow
// Crime movie does NOT penalize the entire Crime genre!

import { FEEDBACK_SIGNALS, DISLIKE_REASONS } from './config.js';
import { extractMovieDNA } from './dna.js';
import { upsertFeature, rebuildClusters } from './profile.js';

export function recordFeedback(profile, movieTuple, status, opts = {}) {
  if (!movieTuple) return profile;
  const dna = extractMovieDNA(movieTuple);
  const id = dna.id;
  const signal = FEEDBACK_SIGNALS[status] ?? 0;
  const reason = opts.reason || null;

  profile.interactions[id] = {
    status,
    rating: opts.rating ?? null,
    reason,
    updatedAt: Date.now(),
  };

  // Maintain status lists cleanly without contradiction
  const remove = (arr, x) => arr.filter(v => v !== x);
  if (status === 'watched' || status === 'loved' || status === 'liked' || status === 'neutral' || status === 'disliked' || status === 'hated') {
    if (!profile.watchedMovies.includes(id)) profile.watchedMovies.push(id);
    profile.watchlist = remove(profile.watchlist, id);
  }
  if (status === 'watchlist') {
    if (!profile.watchlist.includes(id)) profile.watchlist.push(id);
  }
  if (status === 'loved' || status === 'liked') {
    if (!profile.favoriteMovies.includes(id)) profile.favoriteMovies.push(id);
    profile.dislikedMovies = remove(profile.dislikedMovies, id);
  } else if (status === 'disliked' || status === 'hated') {
    if (!profile.dislikedMovies.includes(id)) profile.dislikedMovies.push(id);
    profile.favoriteMovies = remove(profile.favoriteMovies, id);
  } else if (status === 'neutral' || status === 'watched') {
    profile.favoriteMovies = remove(profile.favoriteMovies, id);
    profile.dislikedMovies = remove(profile.dislikedMovies, id);
  }

  // Zero-signal statuses (watched without rating, neutral) MUST NOT alter taste!
  if (signal === 0) {
    profile.updatedAt = Date.now();
    return profile;
  }

  // Wrong mood is session-only — never corrupt permanent taste!
  if (reason === 'wrong_mood') {
    profile.updatedAt = Date.now();
    return profile;
  }

  // Negative feedback with specific reason targets ONLY that feature!
  if (signal < 0 && reason && DISLIKE_REASONS[reason]?.target) {
    const target = DISLIKE_REASONS[reason].target;
    const mag = Math.abs(signal) * 0.45;
    if (target === 'pacing_slow') upsertFeature(profile.pacing, 'slow', -mag, 0.25, 'explicit', id);
    else if (target === 'violence') upsertFeature(profile.contentRestrictions, 'violence', -mag, 0.3, 'explicit', id);
    else if (target === 'dark') upsertFeature(profile.atmosphere, 'dark', -mag, 0.25, 'explicit', id);
    else if (target === 'story') dna.stories.forEach(s => upsertFeature(profile.storyThemes, s, -mag * 0.6, 0.15, 'inferred', id));
    else if (target === 'character') dna.characters.forEach(c => upsertFeature(profile.characterArchetypes, c, -mag * 0.6, 0.15, 'inferred', id));
    else if (target === 'genre') dna.genres.forEach(g => upsertFeature(profile.dislikedGenres, g, -mag, 0.25, 'explicit', id));
    rebuildClusters(profile);
    profile.updatedAt = Date.now();
    return profile;
  }

  // Positive or untargeted negative feedback updates DNA dimensions proportionally
  const scale = signal * 0.3;
  dna.genres.forEach(g => upsertFeature(profile.preferredGenres, g, scale * 0.8, 0.15, 'inferred', id));
  dna.stories.forEach(s => upsertFeature(profile.storyThemes, s, scale, 0.2, 'inferred', id));
  dna.characters.forEach(c => upsertFeature(profile.characterArchetypes, c, scale, 0.2, 'inferred', id));
  dna.emotions.forEach(e => upsertFeature(profile.emotionalDrivers, e, scale * 0.85, 0.15, 'inferred', id));
  dna.atmospheres.forEach(a => upsertFeature(profile.atmosphere, a, scale * 0.85, 0.15, 'inferred', id));

  rebuildClusters(profile);
  profile.updatedAt = Date.now();
  return profile;
}
