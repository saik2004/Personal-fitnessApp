# Project Context — Personal Fitness PWA

## 1. Coding & Output Rules

- **Monorepo Structure:** `/server` (Node.js + Express + MongoDB) and `/client` (React + Vite).
- **Module System:**
  - `/server`: JavaScript with **CommonJS (`require` / `module.exports`)**.
  - `/client`: JavaScript with **ES Modules (`import` / `export`)**.
- **Server Port:** `3000` (`http://localhost:3000`).
- **Styling:** Tailwind CSS (mobile-first dark mode).
- **State Management:** Zustand (`useAppStore`, `useWorkoutStore`, `useTimerStore`).
- **Output Standard:** Always provide complete, copy-pasteable files with zero placeholders (`// ...rest of code` is not allowed).
- **Auth (V1):** No login screen. Include an optional `userId: { type: String, default: null }` field in all Mongoose schemas so multi-user auth can be added later without rewriting the DB.

---

## 2. Tech Stack & Installed Packages

- **Frontend (`/client`):** React, Vite, `react-router-dom`, `zustand`, `axios`, `lucide-react`, `vite-plugin-pwa`, Tailwind CSS.
- **Backend (`/server`):** Node.js, `express`, `mongoose`, `dotenv`, `cors`, `multer`, `cloudinary`, `nodemon` (dev).
  - Form videos are uploaded to Cloudinary (auto-compressed); only lightweight `videoUrl` strings are stored in MongoDB.

---

## 3. Design System & UI Conventions

- **Theme:** Mobile-first dark mode.
  - Background: `#121212` (matte charcoal)
  - Elevated Surface / Cards: `#1E1E1E`
  - Subtle Borders / Dividers: `#2A2A2A`
  - Primary Accent: `#007BFF` (electric blue)
  - Text: White (`#FFFFFF`) primary, Muted Gray (`#9CA3AF`) secondary.
- **App Launch:** Custom branded splash/loading screen with app name on initial load.
- **Navigation:** Floating sticky bottom dock (`Home | Workout | History`).
- **Row Style:** Single-column scannable lists with thin horizontal dividers.
- **Muscle Group Indicator (`<MuscleBadge />`):**
  - Replaces muscle icons everywhere (Exercise Library, Split Templates, Active Workout, History).
  - Line 1: Three vertical rounded color bars (`|||`) + bold Muscle Group name.
  - Line 2: Exercise Name in light gray.
  - Color Config (`src/config/muscleColors.js`):
    - Chest: `#EC4899`
    - Back: `#38BDF8`
    - Legs: `#10B981`
    - Shoulders: `#F59E0B`
    - Arms: `#A855F7`
    - Core: `#EF4444`

---

## 4. Global State Architecture (Zustand)

- **`useAppStore`:** Active split, today's workout completion status (drives Home Hero Card post-workout state), cached Exercise Library list, and global Video Player Popup state (`isOpen`, `videoType`, `videoUrl`).
- **`useWorkoutStore`:** Active workout session draft persisted to `localStorage` with a **20-hour expiration window**. Stores current exercises, sets, ticks, swaps, notes, and `startedAt` timestamp. Auto-clears on Finish Workout or after 20 hours.
- **`useTimerStore`:** Global Rest Timer powered by an `endTime` timestamp (stays accurate when phone is locked/backgrounded). Tracks `isRunning`, `isExpanded` (full-page vs tiny floating pill), `durationSeconds`, `remainingSeconds`, `endTime`, and plays a swappable end chime from `/public/sounds/chime.mp3` at `00:00`.

---

## 5. MongoDB Collections

1. **`exercises`**: `userId`, `name`, `muscleGroup`, `videoType` (`cloudinary` | `youtube` | `none`), `videoUrl`, `defaultRestSeconds` (nullable number).
2. **`splits`**: `userId`, `name`, `isActive` (boolean), `days`: `[{ dayOfWeek: 'Mon'..'Sun', label, isRest, exercises: [{ exerciseId, name, muscleGroup }] }]`.
3. **`workoutLogs`**: `userId`, `date` (`YYYY-MM-DD`), `splitId`, `splitDayLabel`, `completedAt`, `exercises`: `[{ exerciseId, name, muscleGroup, wasSwapped, swappedFromName, sets: [{ reps, weight, done }], note }]`.
4. **`weightLogs`**: `userId`, `date` (`YYYY-MM-DD`), `timestamp`, `weightKg`.
5. **`weightGoals`**: `userId`, `targetWeightKg`, `startWeightKg`, `isLocked`, `achievedAt`.
6. **`cardioLogs`**: `userId`, `date` (`YYYY-MM-DD`), `activityType`, `durationMin`, `distanceKm`, `steps`, `note`.

---

## 6. Locked Screen Specifications

- **Home (`/`):** Top nav (app name, profile icon, optional theme toggle). Dynamic Hero Card (Pre-workout: greeting + today's split day; Rest Day: rest view + link to pick any day; Post-workout: motivational message + tomorrow's scheduled split day). 5-box Quick-Action Grid (Split Templates, Workout, Weight Log, Cardio, Exercise Library).
- **Exercise Library (`/exercises`):** Search, muscle filter chips, `+ Add` modal (Cloudinary upload or YouTube link), `<MuscleBadge />` rows + play badge. Global Dark Video Popup (thin top red progress bar, tap play/pause, skip back/fwd, 9:16 & 16:9 expand/shrink, bottom Back button, no notes).
- **Split Templates (`/splits`):** Multiple splits (1 active at a time). Fixed Mon–Sun schedule (Sunday = Rest by default), drag-and-drop days to reorder. Smart exercise input (manual text or auto-suggest dropdown from Exercise Library). Rep ranges/sets optional.
- **Active Workout (`/workout/:dayId` or `/workout/today`):** Swipeable single-exercise cards. Header has exercise name, video play icon, manual `MM:SS` per-exercise timer icon (no fixed presets; auto-triggers on `✓`). Shows previous session sets/notes + previous swap details. Set table (`Set # | Reps | Weight | ✓`) + `+ Add Set` + Note field. Mid-workout Swap Exercise (today only, pulls replacement's last numbers) & Add Exercise. Far-right final card: **Finish Workout** (mini recap → saves to MongoDB → clears 20h draft → redirects to Home post-workout state).
- **Rest Timer (Global):** Manual `MM:SS` input. Full-page view (`MM:SS`, Pause/Resume, Reset, Stop, Back). Back minimizes to tiny floating pill without stopping. Only ends at `00:00` (triggers swappable chime) or Stop.
- **Weight Log (`/weight`):** Main view: Quick Log Input (2-decimal kg, numeric keypad, date picker defaulting to Today, smart Log/Update button) + History List (date/timestamp, weight, delta vs previous, edit/delete). Swipe-left view: Lockable Goal Card (auto-captures `startWeight`, `% left`, edit nudge popup, clean minimal subtle milestone visual on goal reached) + calendar-based 7-day average (works for 2–3x/week or daily) + time-scaled trend chart with dotted goal line.
- **Cardio (`/cardio`):** Main view (Manual Log only, no stopwatch): Activity chips (`Walk (LISS)`, `Run`, `Incline Treadmill`, `Cycling`, `Skipping`, `Custom`), duration, optional distance/steps/note/date + Recent List. Swipe-left view: Weekly Minutes Bar Chart (`Mon–Sun`), 30-Day Activity Mix segmented bar, Compact KPI Strip, Trend Line (`1M | 3M | All` for Weekly Minutes or Pace/Distance).
- **History (`/history` — Workouts Only):** Top shortcut pills to Weight History (`/weight`) and Cardio History (`/cardio`). Calendar + Feed with 2-week instant load; older dates fetch on demand (`GET /api/workouts?date=YYYY-MM-DD`) with minimal sleek signature loading UI. 3-level drill-down: Split Day Card → Exercise List (with subtle note/swap badges) → Exercise Sets, Swap Details & Notes + Edit/Delete.

---

## 7. Handoff Log

- **Current Status:** Phase 5 (History Page — `/history` Workouts Only) complete and verified inside `/client/src`.
  - **History Page (`/history`):** Implemented `pages/History.jsx` and supporting components in `components/history/` (`HistoryCalendar.jsx`, `WorkoutDayCard.jsx`, `ExerciseDetailModal.jsx`).
  - **Routing (`src/App.jsx`):** Wired `/history` to `pages/History.jsx`, updated `/weight` and `/cardio` `ComingSoon` placeholders to Phase 6, and preserved the `900ms` `SplashLoader` timer, `/workout` → `/workout/today` redirect, all existing routes, and global overlays (`BottomNav`, `VideoPopup`, `RestTimer`).
  - **Top Shortcuts & Calendar + 14-Day Instant Feed:** Added top shortcut pills linking to **Weight History** (`/weight`) and **Cardio History** (`/cardio`), a compact dark-mode monthly calendar (`Mon–Sun`) highlighting logged workout dates, and upfront 14-day workout loading (`GET /api/workouts`).
  - **On-Demand Older Date Lookup:** Tapping dates older than 14 days triggers `GET /api/workouts?date=YYYY-MM-DD` with `<AppLoader />` and caches fetched results per date for instant re-selection.
  - **3-Level Drill-Down & Mutations:** Built Level 1 Split Day Cards (date, `splitDayLabel`, exercise/set totals, muscle color indicators), Level 2 expandable `<MuscleBadge />` lists with subtle **Swap** and **Note** micro-badges, and Level 3 detail modal with `Set # | Weight | Reps` table, `swappedFromName` banner, exercise note, inline Edit (`PUT /api/workouts/:id`), and confirmed Delete (`DELETE /api/workouts/:id`) with `useAppStore` synchronization when today's workout is deleted.
- **Completed Phases:** Phase 0 (Base Setup), Phase 1 (Backend Pillar), Phase 2 (Frontend Shell, Design System & Global Stores), Phase 3A (Exercise Library & Split Templates), Phase 3B (Home Dashboard), Phase 4 (Active Workout & Global Rest Timer), Phase 5 (History Page — Workouts Only).
- **Next Phase:** **Phase 6 — Weight Log (`/weight`) & Cardio (`/cardio`) Pages** (Weight Quick Log Input with 2-decimal kg & date picker, History List with deltas & edit/delete, swipe-left Lockable Goal Card + 7-day calendar average + time-scaled trend chart; Cardio Manual Log with activity chips, Recent List, and swipe-left analytics: Weekly Minutes Bar Chart, 30-Day Activity Mix, Compact KPI Strip, and `1M | 3M | All` Trend Line).
