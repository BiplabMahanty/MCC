# Admin AI question workspace

Open **Question Bank → AI Questions** (`/questions/ai`). Both modes require an existing subject and an existing or newly created chapter. The inline chapter form uses the normal chapter API. Changing subject clears the chapter selection.

## Setup

The backend uses Node's built-in HTTPS fetch and the Gemini generateContent API; no extra SDK installation is required. The API key stays in backend environment variables. The ordinary backend process starts a dedicated BullMQ AI worker when a key is configured. MongoDB and Redis must both be available. Restart the backend after setting environment variables; restart/rebuild admin-web as usual.

```dotenv
GEMINI_API_KEY=your_private_key
AI_MODEL=gemini-3.1-flash-lite
AI_MAX_OUTPUT_TOKENS=12000
AI_MAX_CALLS_PER_JOB=60
AI_MONTHLY_BUDGET_USD=8
AI_INSTITUTE_MONTHLY_BUDGET_USD=8
AI_INPUT_USD_PER_MILLION=0.25
AI_OUTPUT_USD_PER_MILLION=1.50
```

Prices are configurable estimates, not a provider invoice. Update rate settings whenever the configured model or provider rates change. Budgets use UTC calendar months and integer micro-dollars. A zero budget blocks new generation. Calls reserve the counted input plus maximum output cost against global and institute limits before generation. Reported usage, including thinking tokens, settles reservations. Unknown network outcomes retain the conservative reservation as spend. Interrupted processes can leave reserved amounts; reconcile against Google usage before administratively releasing them. The UI shows institute spend/reservations; global limits can also stop calls. Taxes, cloud storage, and API usage outside this application are not included.

## Scan

- Upload JPEG, PNG, or WebP. Rotate and crop explicitly, preview, then upload the section. Two-column pages can be supplied as two sections.
- Up to 10 uploaded images per job, including at most two answer-key-only images. Prepared images must be at most 5 MB and 40 megapixels.
- There is no 80-question limit. Each source is read in batches of up to 10 questions with a persisted source/offset checkpoint. Work stops with an explicit error if it reaches the configured call allowance or budget. Existing drafts remain available.
- Truncated or invalid model responses reduce the processing batch size for retry (10 → 5 → 2 → 1); incomplete batches are never saved. Automatic retries remain bounded.
- Answer-key-only images are included with each source batch. Printed numbers are preserved. Unclear/missing answers remain null. The model does not solve questions during extraction.
- Check counts, numbering, language, equations, tables, and answer mapping against the original. AI completeness/accuracy is not guaranteed. Use clearer crops for skipped or unreadable sections. Repeated sections and truncated responses are not silently accepted.
- Diagram regions are flagged for review; the reviewer can upload a cropped source diagram into the question. Automatic diagram segmentation is not implemented.

## Generate and review

- Generate 1–50 MCQs per job, in batches of up to 10. Specify topic, difficulty, language, and class/exam guidance.
- Existing/recent questions and earlier drafts help reduce repeats; exact/fuzzy text comparison flags likely duplicates. This is a heuristic, not a guarantee of originality or semantic uniqueness.
- Use **New alternative** to create a separate one-question job for a selected generated question. The old draft is retained and is not automatically replaced or saved.
- Drafts persist in MongoDB and are accessible through recent job history. **Save review draft** saves edits and the review acknowledgement. Unsaved local edits must be saved before closing the editor; browser refresh warns when edits are pending.
- Assign selected drafts to another subject/chapter with the bulk selector; assignments reset review approval. Topic/difficulty and options can be edited per question.
- **Save selected** commits valid, unskipped drafts without requiring review approval. Unselected drafts stay in the job. The backend always creates committed AI questions as active, including older inactive drafts.
- **Skip** excludes an unwanted draft without deleting it; **Restore** makes it reviewable again.
- Saves use batches of at most 100. Every draft owns a stable question `_id`, so retries/double clicks cannot create a second question. Partial saves report individual failures and can be retried. A short commit lease prevents conflicting edits; a crash lease expires after 10 minutes, and already-created questions are reconciled on repeat commit.

## Backend structure

- `config/ai.js`: model, token, price and budget settings.
- `services/geminiQuestions.service.js`: counted requests, compact provider schema, strict local parsing, safe errors; no search tools.
- `services/aiQuestions.service.js`: institute isolation, chapter validation, jobs/checkpoints, duplicate warnings, review and commit orchestration.
- `services/aiQuestionImages.service.js`: verifies institute-owned Cloudinary assets and derives URLs from stored metadata (no arbitrary remote URLs).
- `services/aiBudget.service.js`: atomic budget reservations and usage recording.
- `models/AiQuestionJob.js`, `AiQuestionDraft.js`, `AiUsage.js`: persistent progress, drafts, usage, and budget counters.
- `queues/aiQuestionQueue.js`, `workers/aiQuestionWorker.js`: serial processing, one automatic retry for temporary network/server failures, restart recovery.
- Admin routes under `/api/admin/ai/questions`: usage, recent jobs, start/get job, edit draft, retry, commit. Existing authentication and admin authorization apply to all routes.

The two job/draft uniqueness indexes are initialized before worker startup. Keep MongoDB index creation permission available during rollout. Mongo transactions are not required for question-save idempotency.

## Validation

Run backend `npm test -- --watch=false` and admin-web `npm run build`. Tests cover >80 extraction, checkpoints/partial failures, schema validation, provider truncation, budget rejection/settlement, institute/chapter ownership, and repeat saves. All provider tests are mocked except an explicit one-question live schema smoke test performed during implementation. A real photographed page and authenticated admin review should be checked before relying on production extraction accuracy.

Implementation validation: 111 backend assertions passed across 24 suites. The existing full-suite Redis queue connections produced teardown warnings and required `--forceExit`; the isolated AI suites can be run separately. Admin production build and a live 284-token structured-generation smoke test passed. Interactive admin testing was blocked by the local app's sign-in screen.

## Mobile admin flow

Three admin-only screens are registered in the existing admin stacks:

1. **AI Questions**: Scan/Generate modes, subject/chapter selection, inline chapter creation modal, camera/gallery upload, optional native cropping, question count/language/syllabus settings, usage estimate.
2. **Review AI questions**: background progress, original source images, editable review modal reusing the structured question editor, correct-answer selection (unknown answers stay null), skip/restore, bulk chapter reassignment, safe saves in chunks of 100, and alternatives for generated questions.
3. **AI history**: the 30 most recent server jobs, resumable drafts and failed jobs. Review progress polling pauses when the screen is not focused or the app goes to the background.

Open **More → AI Questions** or **Question Bank → Scan / Generate with AI**. The phone calls the authenticated backend; it must not contain a Gemini key. Keep `EXPO_PUBLIC_API_URL` pointed at the backend, and run the backend with Redis/MongoDB. No new native dependency was added. `expo-image-picker` was already installed; its camera permission description is now explicit. Rebuild the development client if your installed binary does not already include camera permission.

Photos use JPEG/PNG/WebP up to 5 MB / 40 MP. Native picker cropping is optional and follows the device's controls (iOS can constrain cropping to a square); leave it off for a complete page. Review every uploaded preview. HEIC input needs conversion before scanning. Diagram crops can be attached in the review modal. Native multipart upload now uses a URI/file part; web retains Blob uploads.

The mobile list shows complete question content, all options, and the correct answer. Use **Select all** to select unsaved, unskipped questions, then **Save selected**. Valid questions need no individual review approval. **Edit** opens optional editing; **Save changes** persists only edits, and there is no Active toggle. Saved questions become active automatically. Missing answers and validation errors still block committing the affected question. Leaving a dirty editor asks whether to discard local edits; previously saved server drafts survive closing/restarting the app. Failed submissions retain the same request ID for retry until input changes. Check history if a connection drops after job creation. Native camera, photo permissions, and real-page extraction still need a device smoke test.

Mobile checks: `npm run test:ai`, targeted ESLint, and `npx expo export --platform android --output-dir dist/ai-android-check --max-workers 2`.

Mobile implementation validation: all 10 focused tests passed, and the Android Metro/Hermes export completed (1,161 modules). No physical phone or emulator interaction was performed.
