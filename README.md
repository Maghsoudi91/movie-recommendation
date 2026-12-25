<div align="center">

# 🎬 Movie Recommendation (Roshana)

**An adaptive, hybrid movie recommendation engine and cinematic discovery web app.**

[📖 English Documentation](README.md) · [🇮🇷 مستندات کامل فارسی](README.fa.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-24ebd4.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-7%2F7%20passing-24ebd4.svg)](tests/engine.test.mjs)
[![Languages](https://img.shields.io/badge/UI-English%20%7C%20Persian-blue.svg)](README.fa.md)

</div>

---

## 🌟 Why This Project Exists

Most movie recommendation apps reduce a viewer to a couple of genres and sort by IMDb score. Two people can both pick **Crime**, yet love completely different films:

- **Viewer A** enjoys dark atmosphere, obsessive detectives, serial-killer mysteries, and psychological twists.
- **Viewer B** enjoys charismatic outlaws, high-energy pacing, sharp dialogue, and dark humor.

**Movie Recommendation** discovers *why* a viewer enjoys a movie across narrative structure, character psychology, emotional tone, atmosphere, pacing, and hard practical constraints — while keeping **preference strength** separate from **confidence**, and never assuming that an unwatched movie is disliked.

---

## ✨ Key Features (Plain Language)

- **10-Step Adaptive Taste Discovery**: A progressive quiz (`3 / 10 ▰▰▰▱▱▱▱▱▱▱`) where each step adapts to previous answers. You can multi-select, skip, go back, or enter free text.
- **Tonight Mode ("What should I watch tonight?")**: Need a movie in under 60 seconds? Pick your temporary mood, available time, and viewing context to get 3 curated picks without changing your permanent taste profile.
- **Like / Dislike With Reasons**: Tell the app *why* you disliked a movie (e.g., *slow pacing*). Only that trait is penalized — your love for the rest of the genre stays intact.
- **Decimal Personal Ratings (`0.0` – `10.0`)**: Give exact scores like `7.8` with a synced slider and input box. Personal ratings never overwrite public IMDb scores.
- **Instant Bilingual Search**: Search by title, director, or actor in both English and Persian (including Persian/Arabic digit support and smart name aliases).
- **Hard Filters That Actually Respect You**: Year, runtime union ranges (e.g., *short under 95 min* **or** *long over 150 min* excludes 120-min films), minimum IMDb score, and avoided genres.
- **Taste Analytics**: Visual breakdown of your explicit favorite genres, watched count, watchlist, and average rating.
- **Backup & Restore**: Export or import your entire profile as JSON. Everything runs locally in your browser with zero forced sign-up.

---

## 📸 Visual Tour

> *Note: Currently showing the Persian (RTL) interface. Switch to English live via the `EN` toggle in the header.*

| Desktop Home & Personalized Hero | Mobile Home | Mobile Explore & Filters |
| :---: | :---: | :---: |
| ![Desktop Home](docs/screenshots/home-desktop.jpg) | ![Mobile Home](docs/screenshots/home-mobile.png) | ![Mobile Explore](docs/screenshots/discover-mobile.png) |

---

## 🧭 10-Step Adaptive Taste Discovery Pipeline

| Step | Stage | What It Captures |
| :---: | --- | --- |
| **1** | **Genre Discovery** | Preferred, secondary, and explicitly avoided genres (unselected ≠ disliked) |
| **2** | **Story DNA** | Adaptive subgenres & tropes generated from Step 1 (e.g. *heist*, *whodunit*, *mind games*, *dark humor*) |
| **3** | **Emotional Experience** | Desired feeling while watching (suspense, intellectual engagement, adrenaline, catharsis, realism) |
| **4** | **Cinematic Preferences** | Pacing, story complexity, atmosphere, ending style, and tolerance levels |
| **5** | **Character DNA** | Preferred archetypes (*genius strategist*, *charismatic outlaw*, *ordinary with hidden past*, *obsessive detective*) |
| **6** | **Reference Movie Calibration** | 12–20 personalized movies with 8 statuses (`loved` … `hated`, `watched`, `unwatched`, `watchlist`) |
| **7** | **Practical Constraints** | Minimum IMDb rating, release year, country, and **multi-select runtime union ranges** |
| **8** | **Adaptive Validation** | High-information-gain A/B comparisons to resolve ambiguous preferences |
| **9** | **Taste Profile Generation** | Dual output: structured machine profile + readable Persian/English summary with user correction |
| **10** | **Personalized Activation** | Persistent evolving feed, diversity re-ranking, and continuous feedback loop |

---

## 🏗 System Architecture

```mermaid
flowchart LR
    U[User Input & Explicit Feedback] --> Q[Adaptive 10-Step Questionnaire]
    Q --> P[Multilingual Parser EN / FA]
    P --> TP[Multidimensional Taste Profile]
    DB[(Catalog DB / Compressed Packs)] --> DNA[Movie DNA Extractor]
    LLM[Optional Server-Side LLM Adapter] -.-> DNA
    TP --> REC[Hybrid Recommendation Engine]
    DNA --> REC
    M[Temporary Session Mood] --> REC
    REC --> DIV[Diversity Re-Ranker]
    DIV --> EX[Explainable Picks & Warnings]
```

### Custom Pipeline Layers (Database & Optional LLM)
1. **Catalog / Database Layer**
   The recommendation engine is storage-agnostic and works over any structured movie source: compressed static `packs/*.gz` chunks (for fast static hosting), SQLite / Cloudflare D1, or PostgreSQL. Large movie archives and poster assets are intentionally excluded from this repository to keep it lightweight and respect third-party data licensing.
2. **Optional LLM Layer**
   All core ranking, filtering, feedback updates, and persistence are deterministic and run 100% locally with **zero external API keys**. When connected to a server-side LLM adapter, the pipeline can additionally parse complex free-text Persian prompts, extract deeper semantic themes, and generate spoiler-free synopses — always validated against a strict JSON schema with automatic fallback to the local engine.

---

## 🧠 How the Recommendation Engine Works

### 1. Multidimensional Taste Profile (`engine/profile.js`)
Every feature is stored independently with both **strength** and **certainty**:

```json
{
  "preference": 0.75,
  "confidence": 0.65,
  "evidenceCount": 3,
  "source": "explicit",
  "evidence": ["step2", "tt0114369"],
  "contradictions": []
}
```

- `preference` ranges from `-1.0` (strong dislike) to `+1.0` (strong love).
- `confidence` ranges from `0.0` (unknown) to `1.0` (well-evidenced).
- **Multiple Taste Clusters** keep distinct interests separate (e.g., *dark psychological mystery* alongside *stylish dark-comedy crime*) rather than averaging them into one generic taste.

### 2. Normalized Match Scoring (`engine/engine.js`)
Default configurable weights in `engine/config.js`:

| Dimension | Default Weight |
| --- | :---: |
| Narrative & Story DNA | `22%` |
| Semantic Similarity | `18%` |
| Character Archetypes | `13%` |
| Emotional Experience | `12%` |
| Genre & Subgenre | `10%` |
| Pacing & Complexity | `8%` |
| Atmosphere & Style | `7%` |
| Quality & Audience Signals | `5%` |
| Session Context / Mood | `5%` |

Unknown dimensions are **redistributed** across known dimensions rather than treated as dislikes. Hard constraints (watched movies, avoided genres, year, runtime union ranges) are enforced **before** scoring.

### 3. Diversity Re-Ranking & Continuous Feedback
- Prevents repetitive lists by capping consecutive picks from the same director or primary genre.
- Feedback weights (`loved +1.0`, `liked +0.65`, `neutral 0.0`, `watched 0.0`, `watchlist +0.2`, `not_interested -0.3`, `disliked -0.65`, `hated -1.0`) update the profile incrementally.
- Marking a movie as disliked with `wrong_mood` never alters the permanent profile.

---

## 🗂 Module Structure

| Path | Description |
| --- | --- |
| `engine/config.js` | Configurable scoring weights, feedback signals, diversity limits, constraint maps |
| `engine/parser.js` | Persian/Arabic digit normalization, grouped answers (`الف۳، ب۲، ج۷، د۴`), watched-list extraction |
| `engine/dna.js` | Metadata-to-DNA feature extractor (stories, characters, emotions, atmospheres, pacing, complexity) |
| `engine/profile.js` | Multidimensional taste profile, confidence tracking, taste clusters, Persian profile summary |
| `engine/feedback.js` | Reason-targeted continuous feedback learning |
| `engine/questionnaire.js` | 10-step adaptive discovery engine and runtime/year constraint merging |
| `engine/engine.js` | Hard filtering, normalized scoring, diversity re-ranking, explainable reasons, Tonight Mode |
| `tests/engine.test.mjs` | Automated Node.js acceptance tests |

---

## 🚀 Quick Start

### Run the Acceptance Tests (Node.js 20+)
```bash
node --test tests/engine.test.mjs
```

### Run the Web App Locally
```bash
python -m http.server 8000 --bind 127.0.0.1
```
Open `http://127.0.0.1:8000/` in your browser. Place your catalog chunks in `packs/0.gz` … `packs/N.gz` (and optional posters in `posters/<imdb_id>.jpg`).

---

## 👤 Author & License

**Maghsoudi91** — [GitHub Profile](https://github.com/Maghsoudi91)  
Licensed under the [MIT License](LICENSE).
