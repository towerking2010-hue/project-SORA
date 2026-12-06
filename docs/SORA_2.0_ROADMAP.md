# SORA 2.0 — Product and Engineering Roadmap

**Status:** In progress — companion foundation, local action engine, native reminder integration and gateway safeguards implemented  
**Target repository:** `towerking2010-hue/project-SORA`  
**Implementation base:** `sora-stabilization`  
**Selected direction:** Hybrid AI · Natural voice · Adaptive personality

SORA 2.0 should become a dependable study partner and a competitive study rival: a conversational tutor that can explain, listen, speak, remember learning preferences, build revision material, and challenge the learner. This roadmap extends the current app; it is not a rewrite.

## 1. Non-negotiable preservation rules

The existing SORA app already has useful local-first behavior. These capabilities must remain available and must not depend on the AI service:

- Pomodoro timer, including restoration of an active timer after an app restart
- XP, levels, streaks, daily quests, achievements and rival duel/wager progression
- Built-in and custom flashcards
- Exam countdown and weekly study-minute chart
- Theme selection (Midnight, Lavender, Aurora and Cloud)
- Character artwork/expressions, existing sound effects and device speech synthesis
- Capacitor Android packaging, PWA/offline app shell and current GitHub Actions build

**Data safety:** retain the current `sora_v14` and `sora_rival_v14` records. Add versioned migrations, never silently reset progress, and provide a JSON export/import path before introducing any destructive schema change. Keep the existing logo and character assets unless the owner explicitly approves a replacement.

## 2. SORA 2.0 product experience

### A. Conversational AI companion

Add a dedicated Chat space with a persistent conversation history and a compact composer. It should support:

- Normal conversation and questions about study, without forcing every message into a quiz
- **Tutor mode:** explain a concept simply, then progressively add detail
- **Socratic mode:** guide the learner with questions and hints instead of immediately giving the answer
- **Homework mode:** explain the method and show worked steps; encourage the learner to attempt the next step
- **Exam mode:** generate timed practice, mark answers with explanations, and summarize gaps
- **Challenge mode:** SORA proposes a short head-to-head quiz or timed challenge
- Follow-up questions that use the current conversation context
- Clear AI availability/error states and a visible indication when a response is generated online

Chat history should be stored locally by default. The learner can start a new conversation, rename/delete a conversation, export it, and clear AI memory separately from study progress.

### B. Hybrid AI architecture

**Online path:** the app calls a small authenticated server endpoint. The server calls the configured model provider and returns a normalized response. The provider must be replaceable without rewriting the UI.

**Offline path:** retain the existing local study engine and add useful local behavior: built-in flashcards, saved notes/materials, local revision queues, timers, quests, progress, and deterministic practice from downloaded content. If there is no connection, SORA should say that live AI is unavailable and offer these local tools; she must never pretend a scripted fallback is a live AI answer.

Recommended request flow:

`Capacitor/Web UI → SORA API client → secure serverless API → model adapter → AI provider`

The serverless backend can be deployed separately from the static/PWA app. Keep provider URL, model name and secret key in server environment variables. **Never ship provider keys, privileged tokens, or service-role credentials in JavaScript, the APK, local storage, or public Git history.**

Backend requirements:
- Validate payload size, message roles and allowed modes
- Enforce per-user/session rate limits, request timeouts and sensible token/output limits
- Return typed errors for offline, rate-limited, unavailable and invalid requests
- Avoid logging raw private study content by default
- Add configurable usage caps and a provider-independent model adapter
- Support cancellation and prevent duplicate submissions
- Keep a local-only/demo mode for development and automated tests
- Do not add an account system until sync across devices is actually needed

Provider selection, hosting, budget limits and authentication method are deployment decisions to confirm before production credentials are configured. The architecture must not assume a paid subscription or expose a secret in the client.

### C. Natural voice and hands-free interaction

Build on the current speech synthesis instead of removing it.

- Speech-to-text input with a visible microphone state, permission handling and a clear stop/cancel action
- Natural text-to-speech replies, sentence-aware playback and a stop-speaking control
- Adjustable voice, speaking rate and volume; remember the selected settings locally
- Optional auto-speak for SORA replies, off by default until the user enables it
- Tap-to-interrupt while SORA is speaking
- Spoken response modes for explanations, short answers and quiz questions
- Use the best installed Android/browser voice; clearly fall back when a preferred voice is missing

Use native Android speech/recognition integration where Capacitor WebView browser support is incomplete, with a web fallback for desktop/PWA. Offline recognition and voices depend on the installed device language packs; do not promise offline speech where the device cannot provide it. Keep typed chat fully usable when microphone permission is denied.

### D. Adaptive SORA personality

SORA keeps her recognizable rival energy, but adapts her tone to the learner's context rather than repeating random taunts.

Context rules:
- **Teaching:** patient, clear, and encouraging; teasing must never obscure the explanation
- **Correct answer / progress:** proud, playful and competitive
- **Repeated mistakes:** calm correction, smaller steps and useful hints; no shaming
- **Low motivation / missed days:** supportive comeback, not guilt or punishment
- **Focus session:** concise, firm reminders
- **Break / late session:** gentle and non-intrusive
- **User asks for directness:** answer directly and reduce roleplay

Settings should expose simple controls for warmth, teasing, competitiveness and energy, plus a personality preset. Adaptive mode uses those preferences and the current study context. Personality changes wording only; it must not change factual accuracy, safety behavior, or the quality of explanations.

### E. Learning intelligence and study library

Add these in stages:
- Generate flashcards and practice questions from text the learner pastes
- Summarize notes and create a revision checklist
- Save subjects, topics, notes and generated materials in a local library
- Spaced-repetition review queue with confidence ratings and due dates
- Track weak topics from actual answers, not guesses
- Build a revision plan from exam date, available study time and known weak areas
- Import text-based PDFs first; add image OCR/scanned PDF support only after a clear privacy and performance design
- Export/import study library and progress as a documented backup format

Imported files should be processed only after the user chooses them. Sending content to online AI requires a clear online-processing indication and user action. Provide a way to delete imported material and generated copies.

### F. Rival progression

Build on the existing duel, XP, achievements and wager systems:
- Subject-specific quick battles and weekly rival challenges
- Adaptive difficulty based on demonstrated performance
- Boss exam made from the learner's revision library
- Comeback goals after missed days, without taking away earned progress
- Battle history and fair scoring based on completed questions and sessions
- Optional challenge rewards; never make a wager the default or pressure the learner to spend earned XP

The rival must not fabricate a score or claim to have studied independently. SORA's competitive character is a presentation layer over transparent, testable scoring rules.

### G. Progress and planning

Extend the existing weekly chart with subject/topic breakdown, study time, review accuracy, due reviews and goal completion. Add a weekly review that identifies trends from locally stored data and lets the learner set a realistic next goal. Avoid ranking learners against other people unless an explicit, privacy-conscious social feature is designed later.

## 3. Recommended information architecture

Keep the current Home, Cards and Awards content available. Gradually organize the app into:

1. **Home** — SORA greeting, today's plan, focus timer, quests and rival status
2. **Chat** — AI conversations, tutor modes, voice and attachments
3. **Study** — flashcards, quiz builder, spaced repetition and saved materials
4. **Rival** — daily duel, subject battles, boss exams and progression
5. **Progress** — streaks, study analytics, achievements and exam plan
6. **Settings** — voice, adaptive personality, themes, AI/privacy, backup and restore

On smaller screens, use a compact bottom navigation and avoid putting every feature on one long dashboard. Keep chat composer reachable and make voice controls obvious.

## 4. Engineering structure to introduce incrementally

Do not move all existing code at once. First add tests around current behavior, then extract modules behind stable interfaces.

Suggested future modules:
- `src/core/storage` — versioned local storage, migration, export/import
- `src/core/study-engine` — XP, quests, streaks, timer and achievements
- `src/core/rival-engine` — duel and scoring rules
- `src/ai/client` — chat request/streaming contract and offline detection
- `server/` — serverless API endpoint and provider adapter (separate deployment)
- `src/voice` — speech recognition, synthesis and interruption
- `src/personality` — user preferences and context-to-tone policy
- `src/library` — notes, imported material and spaced repetition
- `tests/fixtures` — migration, scoring, AI adapter and voice capability tests

The current app is a small vanilla JavaScript/Capacitor application. Prefer small modules and existing build tooling over introducing a large framework unless implementation evidence justifies it.

## 5. Delivery phases and acceptance criteria

### Phase 0 — Baseline and safety (first)
- Capture current behavior with automated regression tests
- Document current local-storage schemas and backup behavior
- Add a data export/restore test fixture
- Verify the existing web build and Android debug-APK workflow

**Done when:** existing study flows pass regression tests and a backup can be restored without losing custom cards or progress.

### Phase 1 — Chat foundation
- Add chat screen, conversation model, local history and composer
- Add AI client interface, offline/demo adapter and error handling
- Add serverless API skeleton and provider adapter without committing secrets
- Add tutor, Socratic, homework, exam and challenge mode instructions

**Done when:** chat works against a configured test backend, conversation history survives restart, and offline mode remains honest and useful.

### Phase 2 — Voice
- Add speech-to-text, text-to-speech controls, interruption and preferences
- Add Android native bridge where WebView support requires it
- Add permission-denied and missing-language-pack fallbacks

**Done when:** the user can type or speak a prompt, hear a reply, interrupt playback and continue using the app without granting microphone permission.

### Phase 3 — Adaptive personality
- Add user preference settings and context rules
- Connect study events to intentional character reactions
- Test that teasing never appears in sensitive/error/help contexts where it would be unhelpful

**Done when:** identical learning outcomes produce tone consistent with the selected settings and context, without changing scoring or answer content.

### Phase 4 — Study intelligence
- Add text-to-flashcards, summaries, question generation and spaced repetition
- Add library organization and safe import/export
- Add exam-based revision planning

**Done when:** generated material can be reviewed, edited, saved locally and used offline after creation.

### Phase 5 — Rival and analytics expansion
- Add adaptive subject battles and boss exams
- Add transparent topic-level performance and weekly review
- Preserve existing duel history and progression

**Done when:** rival scoring is reproducible from events, weak-topic suggestions are traceable to answers, and current XP/level/achievement behavior remains intact.

### Phase 6 — Polish and release
- Accessibility, reduced-motion support, loading/error/empty states and small-screen layouts
- Performance and storage checks on lower-end Android devices
- Android permission review, privacy disclosures and backend abuse controls
- Build signed release APK only after secrets/configuration and release signing are handled safely

**Done when:** CI passes, a release build is produced, and the owner verifies install, voice permissions, offline behavior, chat and existing study flows on the target phone.

## 6. Test matrix

Every phase must test:
- Fresh install and upgrade with existing saved data
- Offline start, airplane mode and reconnect
- Timer pause/resume/restart and day-boundary behavior
- Flashcards, custom cards, XP, quests, streaks, wagers, duel outcomes and achievements
- Missing/denied microphone permission and unavailable speech voice
- Backend timeout, rate limit, malformed response and duplicate send
- Theme contrast, small viewport, keyboard open and reduced motion
- Export → clear test profile → import → verify restored data

CI can validate JavaScript behavior and APK assembly. It cannot prove microphone quality, speech voice availability, UI usability or actual Android device behavior; those require physical-device checks.

## 7. Privacy, safety and trust

- Local study progress stays local unless the user explicitly enables a sync feature.
- Do not upload files or notes automatically.
- Explain when a prompt or document is sent to online AI.
- Provide clear controls to delete conversations and local AI memory.
- Never expose API secrets in the client or repository.
- Use age-appropriate, non-shaming study coaching.
- Label generated explanations and generated questions as AI-assisted; encourage checking important academic facts.
- Do not claim that SORA is listening when the microphone is off.
- Do not claim offline AI if only scripted/local study features are running.

## 8. Explicitly out of scope for the first SORA 2.0 release

- Always-on background listening
- Autonomous studying or claims that SORA works between sessions
- Public leaderboards/social accounts
- Paid voice or AI provider dependency as the only way to use the app
- Replacing the current character/logo artwork without approval
- A full framework rewrite

## 9. Current implementation status

This document remains the full product roadmap. The `sora-2.0-foundation` branch now implements an initial slice of Phase 0 and Phase 1:

- Added a dedicated persistent Chat screen with conversation history, new conversation, export and clear controls.
- Added tutor, Socratic, homework, exam and challenge mode selection.
- Added an adaptive personality preference panel for warmth, teasing, competitiveness and energy.
- Added device/browser speech synthesis, speech recognition when available, auto-speak and stop-speaking controls. Recognition is capability-detected; typed chat remains available if unsupported.
- Added local JSON backup/restore for existing study progress, rival progress, chats, companion settings and study library.
- Added a private offline notes library with subject/title organization, edit/delete and `.txt`/`.md` import.
- Added manual Q&A card creation and SM-2-style spaced repetition with Again/Hard/Good/Easy grading and due dates.
- Added a Cloudflare Worker gateway using an OpenAI-compatible provider interface. Provider secrets stay server-side and are never bundled in the app.
- Added gateway deployment instructions, chat assets to the web build/offline cache, and automated smoke tests for the chat and gateway.

**Still required before calling SORA 2.0 complete:** deploy and configure the AI gateway with a provider account/key; configure production rate limits and authentication; verify speech recognition and voice quality on the target Android phone; add native Android speech integration if the WebView does not expose recognition; then implement the document/study-library, spaced-repetition, adaptive rival and analytics phases. The gateway is an integration scaffold until deployed and configured. The app does not currently ship a provider credential or deliver live generative AI out of the box.

All existing XP, levels, quests, streaks, achievements, rival duels, wagers, flashcards, Pomodoro, themes and artwork remain in the existing app code. CI and real-device validation must pass before release.

## 5. Current companion-upgrade implementation

The `sora-companion-upgrade` branch adds the first local action layer while preserving the existing foundation:

- A Planner/Action Center with persistent local tasks and completion tracking.
- SORA chat commands for starting, pausing and resetting the focus timer; adding, listing and completing tasks; setting in-app reminders; creating custom flashcards; saving Study Library notes; checking local progress; and producing a simple study plan.
- Optional notification permission request. The Android Capacitor build now includes native local-notification scheduling for future reminders and cancellation when a task is completed; delivery still needs device verification and is subject to Android notification/battery settings. Browser/PWA retains the in-app fallback.
- Planner data is included in full JSON backup/restore and action assets are included in the offline web shell.
- The owner's previously approved `sora-icon.webp` remains the canonical SORA artwork and is preserved byte-for-byte for PWA and Android launcher use. The in-app portrait uses that same file to prevent an identity mismatch. Alternate expression renders are not displayed until matching expressions derived from and approved against the canonical artwork are available.
- Added a user-editable 2,000-character companion memory note. It stays in local preferences and is included in online chat system context only when the learner has configured live AI; the UI explicitly discloses this transfer.
- Added Cloudflare Worker request-size enforcement (64 KiB) and a required production `CHAT_LIMITER` binding configured for an approximate 20 requests per minute per client IP. The limit is an abuse/cost guard, not authentication or a strict global quota.

This remains a bounded companion, not an unrestricted autonomous agent. The provider-independent tool-call protocol now has a fixed server-side allow-list, argument validation, client-side allow-listed dispatch, action receipts and automated tests. Cloud AI remains unavailable until the gateway is deployed and configured. The gateway still needs a verified identity/session layer and per-user quotas before broad public release. Native Android reminders are integrated but require physical-device verification. Native Android speech, document understanding, richer adaptive rival analytics and actual device validation remain outstanding.
