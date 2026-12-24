# Build Phases Roadmap

> **Workflow Rule:** 1 Phase = 1 Fresh Chat. Paste `PROJECT_CONTEXT.md` + the current phase section below to start each chat. At the end of the phase, append the generated handoff summary to Section 7 of `PROJECT_CONTEXT.md` and commit to Git.

---

## Phase 0 — Base Setup (COMPLETED)
- `/server` (Node.js + Express, CommonJS `require`, Port `3000`, `/api/health` verified).
- `/client` (Vite + React + Tailwind CSS + Zustand + React Router + Axios + Lucide, Port `5173`).

---

## Phase 1 — Backend Pillar (MongoDB + Express + Cloudinary) — NEXT
- **Goal:** Build and test the complete `/server` codebase (using CommonJS `require` / `module.exports` on Port `3000`) so all data structures and APIs are rock-solid before starting the UI.
- **Deliverables:**
  - MongoDB connection config (`config/db.js`), Cloudinary config (`config/cloudinary.js`), Multer video upload middleware, and global error handler.
  - All 6 Mongoose models (`Exercise`, `Split`, `WorkoutLog`, `WeightLog`, `WeightGoal`, `CardioLog`) with optional `userId: { type: String, default: null }`.
  - REST API routes & controllers:
    - `/api/exercises` (CRUD + Cloudinary auto-compressed video upload + update `defaultRestSeconds`)
    - `/api/splits` (CRUD + set active split + reorder Mon–Sun days)
    - `/api/workouts` (create log, get last 14 days, get by exact date `YYYY-MM-DD`, get last logged session for a specific exercise for previous details & swaps, edit, delete)
    - `/api/weight` (CRUD logs + get/set/unlock goal + auto-check goal achievement)
    - `/api/cardio` (CRUD logs)
- **Done When:** Server runs on `localhost:3000`, connects to MongoDB, and core CRUD routes pass quick tests.

---

## Phase 2 — Frontend Shell, Design System & Global Stores
- **Goal:** Establish the exact dark-mode UI foundation, navigation, reusable components, and Zustand stores inside `/client`.
- **Deliverables:**
  - Axios API client pointed at `http://localhost:3000/api`.
  - `src/config/muscleColors.js` & `<MuscleBadge />` (`|||` 3-bar component).
  - Custom branded Splash Loader & reusable minimal sleek signature loading UI component.
  - Main App Shell with Floating Sticky Footer (`Home | Workout | History`) and route placeholders.
  - Zustand stores: `useAppStore`, `useWorkoutStore` (20-hour `localStorage` expiry), `useTimerStore` (`endTime` timestamp logic + swappable chime player at `/public/sounds/chime.mp3`).
  - Global Dark Video Popup Player (9:16 & 16:9 support, thin top red progress bar, bottom Back button, no notes).
- **Done When:** App boots with splash screen, navigates cleanly across routes, and global stores/video modal work without errors.

---

## Phase 3 — Exercise Library & Split Templates
- **Goal:** Build the two data-entry screens so real exercises and your weekly Mon–Sun split live in MongoDB.
- **Deliverables:**
  - **Exercise Library (`/exercises`):** Search, muscle filter chips, `<MuscleBadge />` rows, Add/Edit modal supporting Cloudinary video upload & YouTube URL, triggers global Video Popup.
  - **Split Templates (`/splits`):** Create/edit/duplicate/delete splits, Active split toggle, fixed Mon–Sun schedule (Sunday = Rest by default), drag-and-drop day reordering, smart exercise input (manual or auto-suggest dropdown linked to Exercise Library).
- **Done When:** You can add exercises with videos, build your split, set it Active, and refresh with all data persisted in MongoDB.

---

## Phase 4 — Home Page, Active Workout & Rest Timer
- **Goal:** Complete the core gym-ready loop (app becomes 100% usable at the gym after this phase).
- **Deliverables:**
  - **Home Page (`/`):** Top nav, dynamic Hero Card (Pre-workout, Rest Day, Post-workout motivational message + tomorrow's look-ahead), 5-box Quick-Action Grid.
  - **Active Workout (`/workout/:dayId` & `/workout/today`):** Swipeable single-exercise deck, previous session + previous swap details, set table (`Set # | Reps | Weight | ✓`), `+ Add Set`, notes, mid-workout Swap & Add Exercise, 20-hour `localStorage` recovery, and far-right **Finish Workout** card redirecting to Home.
  - **Rest Timer UI:** Per-exercise manual `MM:SS` setter (no fixed presets), auto-trigger on `✓`, full-page countdown (`Pause`, `Reset`, `Stop`, `Back`), tiny floating bottom pill when minimized, swappable chime at `00:00`.
- **Done When:** You can complete a full swipe workout, refresh mid-session without losing sets, run the timer in the background, hit Finish, and land on Home's post-workout card.

---

## Phase 5 — History Page (Workouts)
- **Goal:** Build the fast, clutter-free workout archive.
- **Deliverables:**
  - Top shortcut pills to Weight History (`/weight`) and Cardio History (`/cardio`).
  - Calendar + Feed loading the last 14 days upfront.
  - On-demand lazy fetch for older calendar dates (`GET /api/workouts?date=YYYY-MM-DD`) showing the minimal sleek signature loading UI.
  - 3-level drill-down: Split Day Card → Exercise List (note/swap micro-badges) → Sets, Swap Details & Notes + Edit/Delete.
- **Done When:** Past workouts from Phase 4 display cleanly across all 3 tap levels, and older dates lazy-load smoothly.

---

## Phase 6 — Weight Log & Cardio Pages
- **Goal:** Build both tracking pages using the unified Main View → Swipe-Left Stats pattern.
- **Deliverables:**
  - **Weight Log (`/weight`):** 2-decimal quick log + date picker + smart Log/Update button, history list with deltas, swipe-left Goal & Stats view (lockable goal card with nudge popup & minimal subtle milestone state,
