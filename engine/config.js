// Roshana Recommendation Engine — Configurable Weights & Thresholds
export const ENGINE_VERSION = 1;

export const MATCH_WEIGHTS = {
  story: 0.22,
  semantic: 0.18,
  character: 0.13,
  emotion: 0.12,
  genre: 0.10,
  pacing: 0.08,
  atmosphere: 0.07,
  quality: 0.05,
  context: 0.05,
};

export const FEEDBACK_SIGNALS = {
  loved: 1.0,
  liked: 0.65,
  neutral: 0.0,
  disliked: -0.65,
  hated: -1.0,
  watchlist: 0.2,
  watched: 0.0, // Never infer positive preference from watched-only!
  not_interested: -0.3,
};

export const DIVERSITY_CONFIG = {
  strongMatchRatio: 0.7,
  adjacentRatio: 0.2,
  experimentalRatio: 0.1,
  maxSameDirector: 2,
  maxSamePrimaryGenre: 3,
  mmrLambda: 0.72,
  candidatePoolSize: 250,
};

export const DISLIKE_REASONS = {
  weak_story: { fa: 'داستان ضعیف', target: 'story' },
  slow_pacing: { fa: 'ریتم کند', target: 'pacing_slow' },
  characters: { fa: 'شخصیت‌ها', target: 'character' },
  predictable: { fa: 'قابل پیش‌بینی بودن', target: 'predictable' },
  violence: { fa: 'خشونت زیاد', target: 'violence' },
  dark_tone: { fa: 'فضای بیش از حد تلخ', target: 'dark' },
  unrealistic: { fa: 'غیرواقعی بودن', target: 'unrealistic' },
  wrong_genre: { fa: 'ژانر نامناسب', target: 'genre' },
  wrong_mood: { fa: 'حالش رو نداشتم', target: null }, // Session-only; no permanent penalty
  other: { fa: 'دلیل دیگر', target: null },
};

export const CONSTRAINTS_OPTIONS = {
  minIMDb: {
    1: 6.0,
    2: 6.5,
    3: 7.0,
    4: 7.5,
    5: null, // Story quality > rating
  },
  minYear: {
    1: 1970,
    2: 1990,
    3: 2000,
    4: 2010,
    5: 0,
  },
  countries: {
    1: ['US', 'GB'],
    2: ['FR', 'DE', 'IT', 'ES', 'DK', 'SE', 'NO', 'NL', 'BE', 'AT', 'CH', 'PL'],
    3: ['KR'],
    4: ['JP'],
    5: ['IN'],
    6: ['IR'],
    7: null, // No restriction
  },
  runtime: {
    1: [0, 89],
    2: [90, 120],
    3: [121, 150],
    4: [0, 999],
  },
};
