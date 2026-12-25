// 10-Step Adaptive Taste Discovery Questionnaire Engine

import { CONSTRAINTS_OPTIONS } from './config.js';
import { parseGroupedAnswers, toLatinDigits } from './parser.js';
import { upsertFeature, rebuildClusters, buildPersianProfileSummary } from './profile.js';

export const TOTAL_STEPS = 10;

export function formatProgress(step, brand = 'روشنا') {
  const s = Math.max(1, Math.min(TOTAL_STEPS, step));
  const bar = '▰'.repeat(s) + '▱'.repeat(TOTAL_STEPS - s);
  const faNum = String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  return `💎 ${brand} | شناخت سلیقه\n${faNum} از ۱۰ ${bar}`;
}

export const STORY_DNA_BY_GENRE = {
  Crime: [
    ['serial_killer', 'قاتل‌های زنجیره‌ای و قتل‌های مرموز'],
    ['heist', 'سرقت‌های هوشمندانه و فریبکاری'],
    ['mafia_gang', 'مافیا و باندهای تبهکاری'],
    ['dark_humor', 'خلافکاری همراه با طنز سیاه'],
    ['rise_and_fall', 'پول، قدرت و ظهور و سقوط'],
    ['cat_and_mouse', 'بازی موش و گربه و عملیات مخفی'],
  ],
  Mystery: [
    ['whodunit', 'کشف هویت قاتل و معماهای چندلایه'],
    ['mind_games', 'بازی‌های ذهنی و پیچش‌های غیرمنتظره'],
    ['cat_and_mouse', 'تعقیب و گریز و افشای تدریجی راز'],
  ],
  Thriller: [
    ['revenge', 'انتقام شخصی'],
    ['survival', 'بقا و آدم‌ربایی'],
    ['mind_games', 'تعلیق روان‌شناختی'],
  ],
  Drama: [
    ['true_story', 'داستان‌های واقعی و الهام‌بخش'],
    ['rise_and_fall', 'جاه‌طلبی و تصمیم‌های دشوار'],
  ],
  Action: [
    ['revenge', 'انتقام خونسرد و عدالت شخصی'],
    ['survival', 'عملیات و بقا در شرایط بحرانی'],
  ],
};

export function getAdaptiveStoryOptions(profile) {
  const chosenGenres = Object.entries(profile.preferredGenres || {})
    .filter(([, v]) => v.preference > 0)
    .map(([k]) => k);
  const list = [];
  const seen = new Set();
  for (const g of (chosenGenres.length ? chosenGenres : ['Crime', 'Mystery', 'Thriller'])) {
    for (const item of STORY_DNA_BY_GENRE[g] || []) {
      if (!seen.has(item[0])) {
        seen.add(item[0]);
        list.push(item);
      }
    }
  }
  return list;
}

export function applyStepAnswer(profile, step, answer) {
  if (step === 1 && answer?.genres) {
    for (const g of answer.genres) upsertFeature(profile.preferredGenres, g, 0.7, 0.6, 'explicit', 'step1');
    for (const g of answer.disliked || []) {
      delete profile.preferredGenres[g];
      upsertFeature(profile.dislikedGenres, g, -0.8, 0.7, 'explicit', 'step1');
    }
  } else if (step === 2 && answer?.stories) {
    for (const s of answer.stories) upsertFeature(profile.storyThemes, s, 0.75, 0.65, 'explicit', 'step2');
  } else if (step === 3 && answer?.emotions) {
    for (const e of answer.emotions) upsertFeature(profile.emotionalDrivers, e, 0.7, 0.6, 'explicit', 'step3');
  } else if (step === 4) {
    if (answer?.pacing) upsertFeature(profile.pacing, answer.pacing, 0.7, 0.6, 'explicit', 'step4');
    if (answer?.atmosphere) for (const a of answer.atmosphere) upsertFeature(profile.atmosphere, a, 0.7, 0.6, 'explicit', 'step4');
  } else if (step === 5 && answer?.characters) {
    for (const c of answer.characters) upsertFeature(profile.characterArchetypes, c, 0.75, 0.65, 'explicit', 'step5');
  } else if (step === 7) {
    const parsed = typeof answer === 'string' ? parseGroupedAnswers(answer) : answer || {};
    if (parsed.a?.length) {
      const val = CONSTRAINTS_OPTIONS.minIMDb[parsed.a[0]];
      profile.constraints.minimumIMDbRating = val ?? null;
      if (parsed.a.includes(5)) profile.constraints.prioritizeStoryQuality = true;
    }
    if (parsed.b?.length) {
      const years = parsed.b.map(n => CONSTRAINTS_OPTIONS.minYear[n]).filter(v => v !== undefined);
      if (years.length) profile.constraints.minimumYear = Math.min(...years) || null;
    }
    if (parsed.c?.length) {
      if (parsed.c.includes(7)) profile.constraints.countryRestriction = null;
      else {
        const cs = parsed.c.flatMap(n => CONSTRAINTS_OPTIONS.countries[n] || []);
        profile.constraints.countryRestriction = cs.length ? [...new Set(cs)] : null;
      }
    }
    if (parsed.d?.length) {
      const ranges = parsed.d.map(n => CONSTRAINTS_OPTIONS.runtime[n]).filter(Boolean);
      if (ranges.length) {
        profile.constraints.runtimeRanges = ranges;
        profile.constraints.minimumRuntime = Math.min(...ranges.map(r => r[0]));
        profile.constraints.maximumRuntime = Math.max(...ranges.map(r => r[1]));
      }
    }
  } else if (step === 10) {
    profile.onboarded = true;
  }

  profile.step = Math.min(TOTAL_STEPS, step + 1);
  rebuildClusters(profile);
  profile.updatedAt = Date.now();
  return {
    progress: formatProgress(Math.min(TOTAL_STEPS, step)),
    summaryFa: step === 9 ? buildPersianProfileSummary(profile) : null,
    profile,
  };
}

export function getStepCount() {
  return TOTAL_STEPS;
}
