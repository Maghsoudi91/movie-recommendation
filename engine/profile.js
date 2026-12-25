// Multidimensional Taste Profile Builder
// Keeps preference strength (-1..+1) SEPARATE from confidence (0..1).
// Never assumes unknown = disliked, never assumes watched = loved.

import { ENGINE_VERSION } from './config.js';

export function createEmptyProfile(ownerSeed = false) {
  const base = {
    profileVersion: ENGINE_VERSION,
    onboarded: false,
    step: 1,
    preferredGenres: {},   // { [genre]: FeatureEntry }
    dislikedGenres: {},
    storyThemes: {},
    characterArchetypes: {},
    emotionalDrivers: {},
    atmosphere: {},
    pacing: {},
    complexity: {},
    contentRestrictions: {},
    constraints: {
      minimumYear: null,
      minimumRuntime: null,
      maximumRuntime: null,
      runtimeRanges: [],   // Union of ranges, e.g. [[0,89],[121,150]]
      minimumIMDbRating: null,
      countryRestriction: null,
      prioritizeStoryQuality: true,
    },
    watchedMovies: [],     // string[] IMDb IDs — NEVER implies positive preference!
    favoriteMovies: [],
    dislikedMovies: [],
    watchlist: [],
    interactions: {},      // { [id]: { status, rating?, reason?, updatedAt } }
    tasteClusters: [],     // Distinct multi-taste clusters (never averaged into 1 vector)
    temporaryMood: null,   // Session-only context — never corrupts permanent profile
    updatedAt: Date.now(),
  };

  // Explicit owner-only seed — NEVER applied to new users by default!
  if (ownerSeed) {
    base.watchedMovies = [
      'tt0114369', // Se7en (1995) — kept in history even though minYear = 2000
      'tt1392214', // Prisoners (2013)
      'tt0407887', // The Departed (2006)
      'tt7888964', // Nobody (2021)
      'tt8367814', // The Gentlemen (2019)
      'tt0993846', // The Wolf of Wall Street (2013)
    ];
    base.constraints = {
      minimumYear: 2000,
      minimumRuntime: 90,
      maximumRuntime: 150,
      runtimeRanges: [[90, 150]],
      minimumIMDbRating: null,
      countryRestriction: null,
      prioritizeStoryQuality: true,
    };
  }
  return base;
}

export function upsertFeature(bucket, key, delta, confidenceBoost = 0.25, source = 'explicit', evidence = null) {
  const prev = bucket[key] || {
    preference: 0,
    confidence: 0,
    evidenceCount: 0,
    source,
    evidence: [],
    contradictions: [],
    lastUpdated: Date.now(),
  };

  const nextPref = Math.max(-1, Math.min(1, prev.preference + delta));
  const nextConf = Math.max(0, Math.min(1, prev.confidence + confidenceBoost));

  if (evidence) {
    if ((delta > 0 && prev.preference < -0.2) || (delta < 0 && prev.preference > 0.2)) {
      prev.contradictions.push(evidence);
    } else {
      prev.evidence.push(evidence);
    }
  }

  bucket[key] = {
    ...prev,
    preference: Number(nextPref.toFixed(3)),
    confidence: Number(nextConf.toFixed(3)),
    evidenceCount: prev.evidenceCount + 1,
    source: source === 'explicit' ? 'explicit' : prev.source,
    lastUpdated: Date.now(),
  };
}

export function rebuildClusters(profile) {
  const clusters = [];
  const stories = profile.storyThemes || {};
  const chars = profile.characterArchetypes || {};
  const atms = profile.atmosphere || {};

  if ((stories.serial_killer?.preference > 0.2 || stories.whodunit?.preference > 0.2 || atms.dark?.preference > 0.2)) {
    clusters.push({
      id: 'dark_mystery',
      labelFa: 'تاریک، روان‌شناختی و معمایی',
      tags: ['serial_killer', 'whodunit', 'mind_games', 'dark', 'obsessive_detective'],
    });
  }
  if ((stories.dark_humor?.preference > 0.2 || chars.charismatic_outlaw?.preference > 0.2 || atms.stylish?.preference > 0.2)) {
    clusters.push({
      id: 'stylish_crime',
      labelFa: 'جنایی، کاریزماتیک و پرانرژی با طنز سیاه',
      tags: ['mafia_gang', 'heist', 'dark_humor', 'charismatic_outlaw', 'stylish', 'rise_and_fall'],
    });
  }
  if ((stories.revenge?.preference > 0.2 || chars.ordinary_hidden?.preference > 0.2 || chars.antihero?.preference > 0.2)) {
    clusters.push({
      id: 'tense_action',
      labelFa: 'اکشن، انتقام و شخصیت خونسرد',
      tags: ['revenge', 'survival', 'ordinary_hidden', 'antihero', 'tense'],
    });
  }

  profile.tasteClusters = clusters;
  return clusters;
}

export function buildPersianProfileSummary(profile) {
  const top = (bucket, n = 3) =>
    Object.entries(bucket || {})
      .filter(([, v]) => v.preference > 0.15)
      .sort((a, b) => b[1].preference - a[1].preference)
      .slice(0, n)
      .map(([k]) => k);

  const favGenres = top(profile.preferredGenres, 3);
  const favStories = top(profile.storyThemes, 3);
  const favChars = top(profile.characterArchetypes, 2);
  const avoids = Object.entries(profile.dislikedGenres || {})
    .filter(([, v]) => v.preference < -0.2)
    .map(([k]) => k);

  if (!favGenres.length && !favStories.length && !favChars.length) {
    return 'هنوز داده کافی برای ساخت شناسنامه سینمایی تو وجود ندارد. چند ژانر یا فیلم محبوبت را انتخاب کن تا تحلیل دقیق‌تری بسازیم.';
  }

  const parts = [];
  if (favStories.length) parts.push(`عناصر داستانی مثل ${favStories.join('، ')}`);
  if (favChars.length) parts.push(`شخصیت‌هایی با تیپ ${favChars.join(' و ')}`);
  if (favGenres.length) parts.push(`ژانرهای ${favGenres.join('، ')}`);

  let text = `بر اساس انتخاب‌های خودت، بیشتر جذب ${parts.join(' در کنار ')} می‌شوی.`;
  if (avoids.length) text += ` ترجیح می‌دهی از ${avoids.join('، ')} دوری کنی.`;
  if (profile.tasteClusters?.length > 1) {
    text += ` سلیقه تو چندبعدی است و شامل ${profile.tasteClusters.map(c => c.labelFa).join(' و ')} می‌شود.`;
  }
  return text;
}
