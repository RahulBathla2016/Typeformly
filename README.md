# Typeformly — A Clone of Typeform

An editorial, conversational form builder and interactive survey platform inspired by **Typeform**, built with **Next.js**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **FastAPI**.

## Key Features

- **Editorial Landing Page:** Alternating Deep Plum (`#261E24`) and Warm Alabaster (`#FAF8F5`) bands, Georgia serif typography, interactive ASK / ACT / LEARN stages, frosted glass mega-menus, full-bleed tech-stack marquees, and Ask Ty quick-launch.
- **Conversational Respondent Flow (`/f/[slug]`):** One-question-at-a-time navigation (`Enter ↵`, `A/B/C`, `1–5` shortcuts), conditional logic jumps, validation, and designer themes.
- **Form Builder & Dashboard (`/dashboard`, `/forms/[id]/edit`):** Create forms from scratch or templates (*Customer Feedback*, *Lead Capture*, *Interactive Quiz*, *Event Registration*) with live preview.
- **Response Analytics & CSV Export (`/forms/[id]/results`):** Funnel metrics, average completion time, per-question breakdowns, response drawer, and CSV export.

## Project Structure

- `backend/app/` — FastAPI routes, models, schemas & database logic
- `backend/tests/` — Backend API test suite
- `frontend/app/` — Next.js App Router pages (`dashboard`, `design`, `f`, `forms`, landing `page.tsx`)
- `frontend/components/` — UI & feature components (`builder`, `dashboard`, `landing`, `respondent`, `results`, `ui`)

## Local Setup

### Backend (FastAPI)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend (Next.js)
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```
