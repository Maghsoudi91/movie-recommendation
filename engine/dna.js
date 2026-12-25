// Movie DNA Feature Extractor — derives narrative, emotional, character & pacing features
// Works on FilmKhoob/Roshana 12-element tuples:
// [id, title, year, runtime, genres, rating, votes, rt, director, cast, poster, overview]

const KEYWORD_MAP = {
  // Story themes / narrative tropes
  serial_killer: /\b(serial killer|murderer|seven deadly|homicide|killer)\b/i,
  whodunit: /\b(detective|investigat|mystery|clue|disappear|missing|murder)\b/i,
  heist: /\b(heist|robbery|rob|steal|thief|bank|con artist|scam)\b/i,
  mafia_gang: /\b(mafia|mob|gang|cartel|syndicate|underworld|crime boss|kingpin)\b/i,
  revenge: /\b(revenge|vengeance|avenge|vigilante|payback|retaliation)\b/i,
  mind_games: /\b(psychological|mind|subconscious|memory|illusion|manipulation|obsession|twist)\b/i,
  rise_and_fall: /\b(ambition|empire|wealth|billion|wall street|rise|power|corrupt|stock)\b/i,
  cat_and_mouse: /\b(undercover|mole|informant|cat and mouse|pursuit|hunt|track down)\b/i,
  survival: /\b(surviv|stranded|island|prison|escape|hostage|kidnap)\b/i,
  true_story: /\b(true story|based on|real life|biograph|autobiograph|historical)\b/i,
  dark_humor: /\b(dark comedy|satire|absurd|cynic|irreverent|witty|eccentric)\b/i,

  // Character archetypes
  genius_strategist: /\b(genius|mastermind|mathematician|strateg|scientist|brilliant|iq)\b/i,
  charismatic_outlaw: /\b(charismatic|smooth|slick|outlaw|con man|kingpin|charming)\b/i,
  ordinary_hidden: /\b(ordinary|quiet|former|retired|hidden past|unassuming|father)\b/i,
  obsessive_detective: /\b(obsess|investigator|detective|fbi|agent|cop|sheriff)\b/i,
  antihero: /\b(amoral|corrupt|anti-hero|antihero|ruthless|mercenary|hitman|assassin)\b/i,

  // Atmosphere / tone
  dark: /\b(dark|gritty|bleak|brutal|sinister|shadow|hell|nightmare|terror)\b/i,
  stylish: /\b(stylish|slick|glamour|luxury|flashy|elegant|witty)\b/i,
  tense: /\b(tense|suspense|thrill|race against|danger|deadly|hostage|trap)\b/i,
  emotional: /\b(heartbreak|grief|love|family|bond|sacrifice|hope|redemption)\b/i,
};

export function extractMovieDNA(m) {
  if (!m) return null;
  const id = m[0];
  const title = m[1] || '';
  const year = Number(m[2]) || 0;
  const runtime = Number(m[3]) || 0;
  const genres = String(m[4] || '').split(',').map(g => g.trim()).filter(Boolean);
  const rating = Number(m[5]) || 0;
  const votes = Number(m[6]) || 0;
  const rt = m[7] != null ? Number(m[7]) : null;
  const director = String(m[8] || '');
  const cast = String(m[9] || '').split(',').map(c => c.trim()).filter(Boolean);
  const overview = String(m[11] || '');
  const text = `${title} ${overview} ${genres.join(' ')}`;

  const stories = [];
  const characters = [];
  const atmospheres = [];
  const emotions = [];

  for (const [key, rx] of Object.entries(KEYWORD_MAP)) {
    if (rx.test(text)) {
      if (['genius_strategist', 'charismatic_outlaw', 'ordinary_hidden', 'obsessive_detective', 'antihero'].includes(key)) {
        characters.push(key);
      } else if (['dark', 'stylish', 'tense', 'emotional'].includes(key)) {
        atmospheres.push(key);
      } else {
        stories.push(key);
      }
    }
  }

  // Infer emotions from genres + story markers (inferred, lower confidence)
  if (genres.includes('Thriller') || stories.includes('cat_and_mouse') || atmospheres.includes('tense')) emotions.push('suspense');
  if (genres.includes('Mystery') || stories.includes('mind_games') || stories.includes('whodunit')) emotions.push('intellectual');
  if (genres.includes('Action') || stories.includes('revenge') || stories.includes('survival')) emotions.push('adrenaline');
  if (genres.includes('Comedy') || stories.includes('dark_humor')) emotions.push('humor');
  if (genres.includes('Drama') || atmospheres.includes('emotional')) emotions.push('emotional_depth');
  if (genres.includes('Biography') || genres.includes('History') || stories.includes('true_story')) emotions.push('realism');

  // Pacing estimate
  let pacing = 'medium';
  if (runtime > 0 && runtime <= 98 && (genres.includes('Action') || genres.includes('Comedy'))) pacing = 'fast';
  else if (runtime >= 145 && genres.includes('Drama') && !genres.includes('Action')) pacing = 'slow';
  else if (genres.includes('Action') || stories.includes('rise_and_fall')) pacing = 'fast';

  // Complexity estimate
  let complexity = 'medium';
  if (stories.includes('mind_games') || (genres.includes('Mystery') && genres.includes('Sci-Fi'))) complexity = 'high';
  else if (genres.includes('Action') && genres.length <= 2 && !genres.includes('Mystery')) complexity = 'low';

  return {
    id,
    title,
    year,
    runtime,
    genres,
    rating,
    votes,
    rt,
    director,
    cast,
    overview,
    stories: [...new Set(stories)],
    characters: [...new Set(characters)],
    atmospheres: [...new Set(atmospheres)],
    emotions: [...new Set(emotions)],
    pacing,
    complexity,
    source: 'inferred_metadata',
    confidence: overview.length > 40 ? 0.65 : 0.35,
  };
}
