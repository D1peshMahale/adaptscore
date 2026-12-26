# AdaptScore: IBPS & SBI Prep — 10-Step Build Roadmap

**App Name:** `AdaptScore: IBPS & SBI Prep`  
**Platform:** Android Mobile App (React Native / Expo -> Google Play) + Python FastAPI SAL Backend  
**Launch Wedge:** 10 Banking Prelims Quant/DI & Reasoning Puzzle Topics  
**Content QA:** Founder personally cross-checks all video topics before publishing

| Step | Milestone | What We Build / Deliver | Status |
| :---: | :--- | :--- | :---: |
| **1** | **SAL Backend Core** | FastAPI server, 5 DB tables (SQLite -> PostgreSQL), BKT mastery, `py-fsrs` revision, Score + Speed Mastery-Gate, 10 Banking topics | **Done** |
| **2** | **All 10 Topic Generators** | Complete zero-hallucination Python generators for all 10 topics (Simplification, Series, Quadratic, %, Profit & Loss, SI/CI, DI, Inequalities/Syllogism, Seating, Floor Puzzles) + matching micro-clip tags | **Done** |
| **3** | **Video & Audio Pipeline** | Copyright-safe **Manim CE + Kokoro-82M TTS + FFmpeg** script producing modular fix clips + stitched full lessons (`video_pipeline/`) | **Done** |
| **4** | **Mobile App Setup (`mobile/`)** | React Native (Expo) Android app connected to FastAPI, language toggle (EN/HI/MR), offline topic cache, Mastery-Gate lock/unlock roadmap foundation | **Done** |
| **5** | **5 Core Student Screens** | Interactive Topic Roadmap, Adaptive Lesson Screen (1st-visit full vs 2nd-visit 90s fix + pace), 10-Q Timed Mock with live stopwatch, Mastery-Gate Result Screen, Daily FSRS Revision Tab | **Done** |
| **6** | **AI Hint & Doubt Drawer** | Cost-capped Gemini Flash-Lite Socratic tutor (gives hints before answers, keeps AI cost <= ₹45/user/mo) | **Next** |
| **7** | **Live Cloud Hosting** | Move SQLite -> Supabase PostgreSQL, deploy FastAPI backend + video CDN so any Android phone can connect | Planned |
| **8** | **Payments & Free-to-Paid Gate** | Topic 1–2 free preview, ₹299/month subscription & exam-cycle pass checkout + GST-ready receipts | Planned |
| **9** | **Closed Beta (20–50 Students)** | Google Play closed test with real IBPS/SBI aspirants, Human QA pass on questions, verify real willingness to pay | Planned |
| **10** | **Play Store Launch & Growth** | Publish `AdaptScore: IBPS & SBI Prep`, daily organic Reels (5/10 -> 90s fix -> 8/10), onboard first 5–6 coaching classes | Planned |
