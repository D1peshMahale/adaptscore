# AdaptScore: IBPS & SBI Prep

Lean, AI-first **Mastery-Gate Self-Adaptive Learning (SAL)** app for Indian Banking Prelims (IBPS PO/Clerk, SBI PO/Clerk, RRB, RBI).

## Step 1 Status: SAL Backend Core (`backend/`)

- **Database:** 5 core tables (`topics`, `content_assets`, `questions`, `student_mastery`, `attempt_logs`) — uses **SQLite locally (₹0)** out of the box and switches to **PostgreSQL / Supabase** when you set the `DATABASE_URL` environment variable.
- **SAL Engine (`sal_engine.py`):**
  - Bayesian Knowledge Tracing (BKT) mastery score (`0.0–1.0`)
  - Guess detection (flags suspiciously fast answers)
  - Score + Speed Mastery-Gate evaluator (`unlock`, `speed_drill`, `remediate_clip`, `rollback_prereq`, `frustration_breaker` after 3 failed attempts)
  - Spaced repetition scheduling via open-source `fsrs` (`py-fsrs`)
- **Zero-Hallucination Question Generators (`generators.py`):** Infinite fresh randomized numbers with mathematically exact answers for Simplification, Number Series, Quadratic Equations, and Percentages.
- **Starter Curriculum (`seed.py`):** All 10 approved Banking Prelims Quant & Reasoning topics with prerequisite graph and modular 90s–2m micro-clip slots.

## Quick Start (Windows PowerShell)

```powershell
cd "D:\Projects\AdaptScore IBPS & SBI Prep\backend"
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m app.seed
uvicorn app.main:app --reload
```

Once running on port 8000, open the `/docs` interactive Swagger UI in your browser.

## Switching to PostgreSQL / Supabase Later

Set `DATABASE_URL` in your environment to your PostgreSQL connection string (`postgresql://USER:PASSWORD@HOST:5432/DBNAME`). If unset, it uses local `adaptscore.db`.

## Core API Loop

1. `GET /topics` — List the 10 Banking Prelims topics & prerequisite order.
2. `GET /lesson/next?user_id=u1&topic_id=1` — First visit returns the **full stitched lesson** (all 90s–2m clips back-to-back); repeat visits return **only the targeted fix clip(s)** for missed sub-concepts.
3. `POST /test/start` — Generates a **fresh randomized 10-question timed test** (prevents memorization on retakes).
4. `POST /attempt/submit` — Logs right/wrong, `time_taken_sec`, guess flag, and updates BKT mastery + `avg_sec_per_q`.
5. `POST /gate/evaluate` — Runs the Mastery-Gate decision (`unlock`, `speed_drill`, `remediate_clip`, `rollback_prereq`, or `frustration_breaker`) and schedules the next FSRS revision date.
6. `GET /revision/due?user_id=u1` — Lists mastered topics due for a quick 3-minute spaced-repetition check.
