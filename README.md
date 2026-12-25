<div align="center">

# 🎬 Movie Recommendation (Roshana)

**A bilingual (English / Persian) adaptive movie recommendation engine and cinematic discovery web app.**

[English](#-overview) · [فارسی](#-معرفی-فارسی) · [Architecture](#-architecture) · [Screenshots](#-screenshots) · [Quick Start](#-quick-start)

</div>

---

## 🌟 Overview

**Movie Recommendation** moves beyond simple genre matching and popularity rankings. It models *why* viewers enjoy a movie across narrative structure, character archetypes, emotional drivers, pacing, atmosphere, and hard constraints — while keeping **preference strength** separate from **confidence**, and never assuming that an unwatched movie is disliked.

### Key Highlights
- **10-Step Adaptive Taste Discovery (`engine/questionnaire.js`)**: Progressive onboarding with dynamic follow-up options, multi-select eras/runtimes, Persian & English input parsing, and live progress indicators.
- **Multidimensional Taste Model (`engine/profile.js`)**: Separate `preference` (`-1` to `+1`) and `confidence` (`0` to `1`) per feature, with **independent Taste Clusters** instead of flattening diverse tastes into one average vector.
- **Movie DNA Extractor (`engine/dna.js`)**: Derives narrative themes, character archetypes, atmosphere, pacing, and complexity from movie metadata.
- **Continuous Feedback Learning (`engine/feedback.js`)**: Supports `loved`, `liked`, `neutral`, `disliked`, `hated`, `watchlist`, and `watched`. Negative feedback with a specific reason (e.g. `slow_pacing`) targets **only** that dimension rather than penalizing the entire genre.
- **Hybrid Recommendation Engine (`engine/engine.js`)**: Hard filtering → normalized multi-dimensional scoring → negative preference penalties → diversity re-ranking → explainable reasons & potential mismatch warnings.
- **Persian Answer Parser (`engine/parser.js`)**: Handles Persian/Arabic digits (`۷٫۸`), grouped answers (`الف۳، ب۲، ج۷، د۴`), and free-text watched lists.
- **Tonight Mode ("What should I watch tonight?")**: Fast 3-pick chooser driven by temporary session mood without corrupting the permanent profile.
- **Bilingual UI (EN / FA, RTL / LTR)** with instant catalog search, decimal personal ratings (`0.0`–`10.0`), director/cast filtering, and JSON backup/restore.

---

## 📸 Screenshots

| Desktop Home | Mobile Home | Mobile Explore |
| :---: | :---: | :---: |
| ![Desktop Home](docs/screenshots/home-desktop.jpg) | ![Mobile Home](docs/screenshots/home-mobile.png) | ![Mobile Explore](docs/screenshots/discover-mobile.png) |

---

## 🏗 Architecture

```mermaid
flowchart LR
    U[User Input & Feedback] --> Q[Adaptive Questionnaire]
    Q --> P[Persian/English Parser]
    P --> TP[Multidimensional Taste Profile]
    DB[(Catalog Database / Compressed Packs)] --> DNA[Movie DNA Extractor]
    LLM[Optional LLM Adapter] -.-> DNA
    TP --> REC[Hybrid Recommendation Engine]
    DNA --> REC
    M[Session Mood Context] --> REC
    REC --> D[Diversity Re-Ranker]
    D --> EX[Explainable Picks & Warnings]
```

### Custom Pipeline Layers (Database & Optional LLM)
- **Catalog / Database Layer**: The engine operates on any structured catalog source (local compressed `packs/*.gz` chunks for static hosting, SQLite/D1, or PostgreSQL). Movie archives and posters are excluded from this repository to respect third-party licensing and keep the repo lightweight.
- **Optional LLM Layer**: The core scoring, filtering, diversity ranking, and persistence are deterministic and work 100% locally with zero external API keys. An optional server-side LLM adapter can be plugged in for deeper free-text Persian parsing, spoiler-free synopsis generation, and semantic embeddings — always returning validated JSON with graceful fallback to the local engine.

### Core Modules
| File | Responsibility |
| --- | --- |
| `engine/config.js` | Configurable scoring weights, feedback signals, and diversity ratios |
| `engine/parser.js` | Persian/Arabic digit normalization, grouped answer parser, watched-title extraction |
| `engine/dna.js` | Metadata-to-DNA feature extractor (stories, characters, emotions, pacing) |
| `engine/profile.js` | Multidimensional taste profile, confidence tracking, and taste clusters |
| `engine/feedback.js` | Reason-targeted continuous feedback learning |
| `engine/questionnaire.js` | 10-step adaptive discovery engine and constraint merging |
| `engine/engine.js` | Hard filtering, normalized scoring, diversity re-ranking, Tonight Mode |

---

## 🚀 Quick Start

### 1. Run Acceptance Tests
Requires Node.js 20+:
```bash
node --test tests/engine.test.mjs
```

### 2. Serve the Web App Locally
```bash
python -m http.server 8000 --bind 127.0.0.1
```
Then open `http://127.0.0.1:8000/` in your browser. Place your licensed/generated movie catalog chunks in `packs/0.gz` … `packs/N.gz` (and optional local poster thumbnails in `posters/<imdb_id>.jpg`).

---

## 👤 Author

**Maghsoudi91** — [GitHub](https://github.com/Maghsoudi91)

Licensed under the [MIT License](LICENSE).

---

<div dir="rtl">

## 🇮🇷 معرفی فارسی

**مووی ریکامندیشن (روشنا)** یک موتور پیشنهاد فیلم دوزبانه (انگلیسی / فارسی) و اپلیکیشن وب کشف فیلم است که به‌جای تکیه صرف بر ژانر یا امتیاز IMDb، تلاش می‌کند **علت علاقه کاربر به فیلم** را کشف کند.

### ویژگی‌های اصلی
- **کشف سلیقه ۱۰ مرحله‌ای تطبیقی (`engine/questionnaire.js`):** پرسش‌های مرحله‌ای و هوشمند با نوار پیشرفت (`۳ از ۱۰ ▰▰▰▱▱▱▱▱▱▱`)، چندانتخابی بودن بازه سال و مدت، و امکان بازگشت و اصلاح.
- **مدل چندبعدی سلیقه (`engine/profile.js`):** تفکیک کامل **شدت علاقه (`-1` تا `+1`)** از **میزان اطمینان (`0` تا `1`)** و پشتیبانی از چندین **خوشه سلیقه مستقل** (بدون میانگین‌گیری ساده).
- **استخراج DNA فیلم (`engine/dna.js`):** تحلیل ساختار داستان، تیپ شخصیت‌ها، تجربه احساسی، فضا، ریتم و پیچیدگی.
- **یادگیری پیوسته از بازخورد (`engine/feedback.js`):** پشتیبانی از وضعیت‌های مختلف (`عاشقشم`، `دوست داشتم`، `معمولی`، `نپسندیدم`، `متنفر بودم`، `دیده‌ام` و `برای بعد`). اگر فیلمی به‌خاطر «ریتم کند» رد شود، فقط همان ویژگی جریمه می‌شود و کل ژانر آسیب نمی‌بیند.
- **پارسر پاسخ فارسی (`engine/parser.js`):** پشتیبانی از اعداد فارسی/عربی (`۷٫۸`)، پاسخ‌های گروهی مثل `الف۳، ب۲، ج۷، د۴` و استخراج لیست فیلم‌های دیده‌شده بدون فرض مثبت بودن.
- **حالت «امشب چی ببینم؟»:** ارائه ۳ پیشنهاد سریع بر اساس حال‌وهوای موقت جلسه، بدون خراب کردن پروفایل دائمی کاربر.

### لایه‌های سفارشی (دیتابیس و LLM اختیاری)
- **لایه دیتابیس:** موتور با هر منبع داده ساختاریافته (بسته‌های فشرده `packs/*.gz`، دیتابیس‌های SQL مثل D1/SQLite یا PostgreSQL) کار می‌کند. فایل‌های حجیم آرشیو و پوسترها برای رعایت مجوز منابع و سبک ماندن مخزن در گیت قرار داده نشده‌اند.
- **لایه LLM (اختیاری):** هسته امتیازدهی، فیلترها و یادگیری کاملاً محلی و بدون نیاز به API Key کار می‌کند؛ اما می‌توان یک آداپتور LLM سمت سرور را برای تحلیل عمیق‌تر متن آزاد فارسی، خلاصه‌های بدون اسپویل و Embedding معنایی به آن متصل کرد.

### اجرای تست‌های خودکار
```bash
node --test tests/engine.test.mjs
```

</div>
