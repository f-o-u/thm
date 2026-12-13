# BriefReady

**Team:** Lumina Forge  
**Project Lead & Sole Developer:** Gunja Pavani  

BriefReady is an AI-powered project requirement analysis platform that transforms vague, incomplete client messages into structured, **evidence-verified** project briefs, prioritised clarification questions, and preparation checklists.

---

## Problem Statement

Freelancers, independent software developers, UI/UX designers, small development teams, and project consultants regularly receive ambiguous requests such as:

> *"I need a modern e-commerce website. It should be easy to use, secure and delivered quickly. Include online payments. I will provide the product images."*

Starting implementation without resolving what is missing or subjective leads to misunderstandings, scope disputes, rework, delayed delivery, and poor client satisfaction. Existing note-taking and task tools help organize notes, but they do not verify whether extracted requirements are genuinely supported by the client's original message.

---

## Target Users

- Freelancers
- Independent software developers
- UI/UX designers
- Small development teams
- Project consultants

---

## Solution & Key Differentiator

BriefReady integrates Google Gemini for requirement extraction with a **deterministic server-side evidence-verification engine**:

> **AI may suggest requirements, but a requirement is never marked `CONFIRMED` unless it is supported by verified evidence from the client's original message.**

### How Evidence Verification Works

1. The server splits the client's original message into indexed sentences (`S1`, `S2`, `S3`, ...), preserving exact character spans.
2. Gemini receives the numbered sentences and returns structured JSON associating candidate requirements with supporting sentence IDs.
3. The server validates every returned sentence ID against the real sentence index (rejecting invalid or fabricated IDs).
4. The server retrieves the actual source sentences from the original text—never trusting AI-generated quotations.
5. Deterministic verification rules check lexical/concept grounding, block invented specifics (unfounded numbers, budgets, dates, or third-party vendors), and detect subjective vague expressions.
6. Unverified suggestions and vague items are classified as `UNCLEAR` (or kept separate as unverified suggestions) instead of `CONFIRMED`.

---

## Implemented Features (Round 2)

- **Landing Overview & Problem Framing:** Clear value proposition, illustrative example preview (explicitly labeled as an illustrative sample), three-step workflow breakdown, and privacy safeguards.
- **Analysis Workspace:** Client request editor with optional project name, character validation (20–15,000 characters), loading state, reset control, and clear error feedback.
- **Non-Client Metadata Filtering & Indexed Evidence Viewer:** Filters pasted headings, labels, instructions, expected outputs, and test descriptions before indexing client sentences (`S1..Sn`), with clickable highlighting from every requirement, vague term, contradiction, and question.
- **Requirement Classification & Sequential IDs:** Separates **Confirmed** (`REQ-1..N`, evidence-verified), **Unclear** (`UNC-1..N`, subjective or conflicting items), **Unverified AI Suggestions** (`SUG-1..N`, blocked from Confirmed status), and **Missing** information (`MISS-1..N`), with exact 1-to-1 summary counts.
- **Contradiction Detection:** Rule-based and AI-verified conflict checks (login vs. guest, online vs. offline payments, web-only vs. native mobile, public vs. internal access, asset ownership, conflicting budgets/timelines) that avoid silently picking one side and generate high-priority resolution questions.
- **Rule-Based Vague Language Detector:** Identifies subjective phrases (`modern`, `attractive`, `user-friendly`, `easy to use`, `fast`, `quickly`, `soon`, `secure`, `professional`, `high quality`, `scalable`, etc.), explains why each is vague, and suggests a clarification question.
- **Prioritised Clarification Questions:** Deduplicated, answered-question filtered, grouped into `HIGH`, `MEDIUM`, and `LOW` priority (`Q-1..N`) with one-click copy.
- **Editable Project Brief Workspace:** Editable title, overview, objective, deliverables, confirmed requirements, constraints, budget, deadline, responsibilities, acceptance criteria, unclear items, missing information, and pending decisions. Missing fields default to `"To be confirmed"`.
- **Interactive Preparation Checklist:** Grouped into Confirmed tasks, Tasks requiring clarification, and Pending client decisions with check/uncheck, inline editing, deletion, and custom task creation.
- **Scope Risk Indicator:** Transparent deterministic rule-based indicator (`Low`, `Medium`, `High`) listing contributing factors with an explicit planning disclaimer.
- **Demo Workspace:** Five realistic sample client requests (E-commerce website, Mobile application, Portfolio website, College management system, UI/UX design project), all routed through the live backend analysis and verification pipeline.
- **Stateless Privacy Protections:** No database storage of client messages, no full-request logging, server-side Gemini key isolation, and Zod input/output validation.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide icons
- **Backend:** Node.js, Express, `tsx`
- **AI Integration:** Google Gemini API (`@google/genai` SDK, `gemini-4-hydrogen` with automatic `gemini-3.5-flash-lite` fallback on quota/transient errors, server-side only)
- **Validation:** Zod
- **Testing:** Vitest

---

## Architecture Overview

```
Client (React + Vite)
  ├── GET  /api/health    -> Service & configuration readiness check
  ├── GET  /api/samples   -> Five realistic demo client requests
  └── POST /api/analyze   -> Stateless analysis pipeline:
        1. Zod input validation (server/schemas.ts)
        2. Deterministic sentence segmentation (server/sentenceSplitter.ts)
        3. Rule-based vague language detection (server/vagueDetector.ts)
        4. Gemini structured extraction (server/geminiService.ts)
        5. Server-side evidence verification & classification (server/evidenceVerifier.ts)
        6. Brief, checklist & scope risk generation (server/briefAndChecklist.ts)
```

---

## Installation & Environment Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (copy `.env.example` to `.env` for local runs outside AI Studio):
   ```bash
   cp .env.example .env
   ```
   Required variables in `.env.example`:
   - `GEMINI_API_KEY`: Server-side Google Gemini API key (obtained from Google AI Studio; never exposed in frontend code).
   - `APP_URL`: Hosted application URL.

---

## Running Locally

Start the full-stack Express + Vite server on port `3000`:

```bash
npm run dev
```

Build for production and run in production mode:

```bash
npm run build
npm start
```

---

## Running Automated Tests

Execute the Vitest suite (covers valid requests, empty/short input, confirmed vs. vague classification, missing info, invalid sentence IDs, unsupported AI suggestions, malformed AI JSON, provider failure, and brief generation with missing info):

```bash
npm test
```

Type-check the codebase:

```bash
npm run lint
```

---

## Deployment Instructions (Google Cloud Run)

1. Ensure `npm run build` succeeds cleanly.
2. Deploy the container or source repository to Google Cloud Run with port `3000` (or Cloud Run's injected `PORT` env var, which `server.ts` reads via `process.env.PORT || 3000`).
3. Set `NODE_ENV=production` and configure `GEMINI_API_KEY` securely using Cloud Run Secrets / Environment Variables.
4. Start command: `npm start` (`NODE_ENV=production tsx server.ts`).

---

## Known Limitations

- **Vague Language Detector Scope:** Uses deterministic pattern rules for common subjective terms; it assists review and does not catch every possible ambiguous expression.
- **Stateless Session:** Analysis results, edited briefs, and checklists live in browser memory during the active session and are not persisted in a database.
- **Scope Risk Indicator:** Preliminary heuristic based on missing items, vague terms, and open high-priority questions; it is not a validated predictor of project failure.

---

## Committed Round 3 Improvements

1. **Interactive Requirement Review** — Users can accept, edit, or reject extracted requirements.
2. **Project-Specific Templates** — Specialised templates for web, mobile, UI/UX, and other project types.
3. **Professional Brief Export and Sharing** — Professional PDF export and sharing functionality.
