import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyProfile } from '../engine/profile.js';
import { parseGroupedAnswers, extractWatchedTitles, parseRating } from '../engine/parser.js';
import { applyStepAnswer, formatProgress } from '../engine/questionnaire.js';
import { recordFeedback } from '../engine/feedback.js';
import { recommend, tonightPicks } from '../engine/engine.js';

const SAMPLE_MOVIES = [
  ['tt0114369', 'Se7en', 1995, 127, 'Crime,Drama,Mystery', 8.6, 1800000, 82, 'David Fincher', 'Brad Pitt, Morgan Freeman', '', 'Two detectives hunt a serial killer who uses the seven deadly sins as his motives.'],
  ['tt1392214', 'Prisoners', 2013, 153, 'Crime,Drama,Mystery', 8.1, 800000, 81, 'Denis Villeneuve', 'Hugh Jackman, Jake Gyllenhaal', '', 'A father investigates the disappearance of his daughter in a dark tense mystery.'],
  ['tt8367814', 'The Gentlemen', 2019, 113, 'Action,Comedy,Crime', 7.8, 400000, 75, 'Guy Ritchie', 'Matthew McConaughey', '', 'A charismatic crime boss tries to sell his empire in a stylish dark comedy with witty gangsters.'],
  ['tt0993846', 'The Wolf of Wall Street', 2013, 180, 'Biography,Comedy,Crime', 8.2, 1600000, 79, 'Martin Scorsese', 'Leonardo DiCaprio', '', 'A charismatic stockbroker rises to wealth and power on Wall Street with dark humor and ambition.'],
  ['tt0407887', 'The Departed', 2006, 151, 'Crime,Drama,Thriller', 8.5, 1400000, 91, 'Martin Scorsese', 'Leonardo DiCaprio, Matt Damon', '', 'An undercover cop and a mole play cat and mouse inside a ruthless mafia gang.'],
  ['tt7888964', 'Nobody', 2021, 92, 'Action,Crime,Drama', 7.4, 340000, 84, 'Ilya Naishuller', 'Bob Odenkirk', '', 'An ordinary quiet father reveals a hidden past and seeks brutal revenge against thugs.'],
  ['tt0209144', 'Memento', 2000, 113, 'Mystery,Thriller', 8.4, 1300000, 93, 'Christopher Nolan', 'Guy Pearce', '', 'A man with memory loss uses mind games and notes to hunt his wife killer.'],
  ['tt1130884', 'Shutter Island', 2010, 138, 'Mystery,Thriller', 8.2, 1400000, 69, 'Martin Scorsese', 'Leonardo DiCaprio', '', 'An FBI detective investigates a disappearance on a dark island with psychological twists.'],
  ['tt0371746', 'Snatch', 2000, 102, 'Comedy,Crime', 8.2, 920000, 74, 'Guy Ritchie', 'Brad Pitt, Jason Statham', '', 'Stylish dark comedy heist with eccentric gangsters and charismatic outlaws.'],
  ['tt1197624', 'Law Abiding Citizen', 2009, 109, 'Action,Crime,Drama', 7.4, 330000, 26, 'F. Gary Gray', 'Gerard Butler', '', 'A mastermind plans ruthless revenge from inside prison in a tense thriller.'],
];

test('1 & 2. Two Crime users with different Story DNA get different rankings', () => {
  const darkUser = createEmptyProfile();
  applyStepAnswer(darkUser, 1, { genres: ['Crime'] });
  applyStepAnswer(darkUser, 2, { stories: ['serial_killer', 'whodunit', 'mind_games'] });
  applyStepAnswer(darkUser, 4, { atmosphere: ['dark'] });

  const stylishUser = createEmptyProfile();
  applyStepAnswer(stylishUser, 1, { genres: ['Crime'] });
  applyStepAnswer(stylishUser, 2, { stories: ['dark_humor', 'mafia_gang', 'heist'] });
  applyStepAnswer(stylishUser, 4, { atmosphere: ['stylish'] });

  const darkRecs = recommend(SAMPLE_MOVIES, darkUser, { limit: 3 }).map(r => r.dna.id);
  const stylishRecs = recommend(SAMPLE_MOVIES, stylishUser, { limit: 3 }).map(r => r.dna.id);

  assert.notDeepEqual(darkRecs, stylishRecs, 'Different Story DNA must produce different top recommendations');
});

test('3 & 4. Watched movies without rating are excluded but NEVER treated as favorites', () => {
  const p = createEmptyProfile(true); // owner seed: 6 watched, 0 favorites
  assert.equal(p.watchedMovies.length, 6);
  assert.equal(p.favoriteMovies.length, 0);
  assert.ok(p.watchedMovies.includes('tt0114369')); // Se7en (1995) kept in history

  const recs = recommend(SAMPLE_MOVIES, p, { limit: 10 }).map(r => r.dna.id);
  for (const w of p.watchedMovies) {
    assert.ok(!recs.includes(w), `Watched movie ${w} must not be recommended again`);
  }
});

test('5. Hard constraints (year & runtime union) are strictly respected', () => {
  const p = createEmptyProfile();
  applyStepAnswer(p, 7, 'الف۵، ب۳، ج۷، د۲ و ۳');
  assert.equal(p.constraints.minimumYear, 2000);
  assert.equal(p.constraints.minimumRuntime, 90);
  assert.equal(p.constraints.maximumRuntime, 150);

  const recs = recommend(SAMPLE_MOVIES, p, { limit: 10 });
  for (const r of recs) {
    assert.ok(r.dna.year >= 2000, `Expected year >= 2000, got ${r.dna.year}`);
    assert.ok(r.dna.runtime >= 90 && r.dna.runtime <= 150, `Expected runtime 90-150, got ${r.dna.runtime}`);
  }
});

test('6 & 14. Temporary mood & wrong_mood feedback do not corrupt permanent profile', () => {
  const p = createEmptyProfile();
  applyStepAnswer(p, 1, { genres: ['Crime'] });
  const before = JSON.stringify(p.preferredGenres);

  const t = tonightPicks(SAMPLE_MOVIES, p, { maxRuntime: 120, genres: ['Comedy'] });
  assert.ok(t.primary, 'Tonight mode should return a primary pick');
  assert.equal(JSON.stringify(p.preferredGenres), before, 'Session mood must not mutate permanent profile');

  recordFeedback(p, SAMPLE_MOVIES[2], 'disliked', { reason: 'wrong_mood' });
  assert.equal(JSON.stringify(p.preferredGenres), before, 'wrong_mood must not penalize permanent genres');
});

test('7, 8 & 9. Persian answer parser handles grouped answers, digits & watched lists', () => {
  assert.deepEqual(parseGroupedAnswers('الف۳، ب۲، ج۷، د۴'), { a: [3], b: [2], c: [7], d: [4] });
  assert.deepEqual(parseGroupedAnswers('الف5، ب3، ج7، د2 و 3'), { a: [5], b: [3], c: [7], d: [2, 3] });
  assert.equal(parseRating('۷٫۸'), 7.8);
  assert.deepEqual(
    extractWatchedTitles('از اینا فقط Se7en و Prisoners و Nobody رو دیدم', ['Se7en', 'Prisoners', 'Nobody', 'Snatch']),
    ['Se7en', 'Prisoners', 'Nobody']
  );
});

test('14b. Targeted slow_pacing dislike does NOT penalize Crime genre', () => {
  const p = createEmptyProfile();
  applyStepAnswer(p, 1, { genres: ['Crime'] });
  const crimeBefore = p.preferredGenres.Crime.preference;
  recordFeedback(p, SAMPLE_MOVIES[1], 'disliked', { reason: 'slow_pacing' });
  assert.equal(p.preferredGenres.Crime.preference, crimeBefore);
  assert.ok(p.pacing.slow.preference < 0);
});

test('17. New users start clean without owner defaults', () => {
  const fresh = createEmptyProfile(false);
  assert.equal(fresh.watchedMovies.length, 0);
  assert.equal(fresh.favoriteMovies.length, 0);
  assert.equal(fresh.constraints.minimumYear, null);
  assert.ok(formatProgress(3, 'روشنا').includes('۳ از ۱۰ ▰▰▰▱▱▱▱▱▱▱'));
});
