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

# PXS Fitness PWA — Phase 6.5 ("Telemetry Dark") Handoff

## 1. Tech Stack & Project Guardrails
- **App:** PXS (Personal mobile-first fitness PWA)
- **Stack:** React, Vite, JavaScript (ES Modules), Tailwind CSS v3, Zustand (`useAppStore`, `useWorkoutStore`, `useTimerStore`), Lucide React, Node.js/Express (CommonJS), MongoDB/Mongoose, Cloudinary.
- **Workflow Rule:** One file at a time. Preserve 100% of existing state, API calls, and business logic unless an explicit UI/UX enhancement is requested. Use targeted line replacements for small tweaks instead of full rewrites.

## 2. "Telemetry Dark" Design System (Locked)
- **Canvas:** OLED `#060608` with sticky blurred headers (`bg-[#060608]/85 backdrop-blur-md border-b border-[#22252F]`) and bottom-dock clearance (`pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))]`).
- **Surfaces:** Charcoal gradient cards (`bg-gradient-to-b from-[#1A1C22] to-[#13141A]` / `#121318`, `border-[#282B36]`, `pxs-sheen`), recessed inner wells (`#0F1015`, `border-[#232632]`).
- **Typography:** `Inter` for bold/extrabold headings (`tracking-tight`), `JetBrains Mono` (`font-mono tabular-nums`) for all metrics, dates, counts, and axis labels.
- **Color Discipline:**
  - `pxs-accent` (`--pxs-accent`, Cobalt `#2F81F7` / Crimson `#F43F5E`) reserved strictly for primary CTAs, active tabs, selected calendar dates, and input focus rings.
  - Module accents: **History** (`pxs-accent` + emerald `#34D399` logged + amber `#F59E0B` today), **Weight** (Ice Sky `#38BDF8` + Volt Lime `#A3E635` LED matrix), **Cardio** (Emerald `#34D399` + Sky `#38BDF8` distance + Amber `#F59E0B` steps/today).
- **UI Patterns (Mandatory):**
  - **No native Chrome `<input type="date">` or expanding dropdowns.** Always use custom Telemetry Dark popup modals (`fixed inset-0 bg-[#060608]/80 backdrop-blur-md`) with a full-width Mon–Sun grid, amber Today box with corner ping dot, logged indicator bars, and `Today` / `Yesterday` 1-tap chips.
  - High-contrast, zero wasted space, no clumsy stacked boxes.

## 3. Completed in This Session
### #6 History (Complete)
- `client/src/components/history/HistoryCalendar.jsx` — Full-width `h-10` Mon–Sun grid, monthly logged-days pill (`{n}d`), unique amber Today tile with corner dot, emerald logged workout bars, solid `pxs-accent` selected tile.
- `client/src/components/history/WorkoutDayCard.jsx` — Charcoal depth card, top row date/time only, compact `9px` mesocycle pill moved inline next to split name, recessed `#0F1015` Level 2 exercise manifest with `01/02` mono serials.
- `client/src/components/history/ExerciseDetailModal.jsx` — Top muscle-color telemetry rail + dot-matrix spread, recessed `#0F1015` sets table (view & edit), left-bordered non-italic note display, confirmed delete box.
- `client/src/pages/History.jsx` — OLED `#060608` canvas, sticky header, Weight Log (sky) & Cardio Log (emerald) shortcut cards, 14-day feed + archived date lookup states.

### #7 Weight & Cardio Logs (Complete)
- `client/src/components/weight/WeightLogView.jsx` — Sky telemetry rail, Quick Weigh-In card, custom `WeightDatePickerModal` popup for both quick-log and inline edit, mono weigh-in history with goal-aware delta colors.
- `client/src/components/weight/WeightStatsView.jsx`:
  - Lockable Goal Card with **4-row × 32-column glowing LED dot-matrix progress bar** (boosted Volt Lime `#A3E635` glow, auto-switches to Mint Emerald `#34D399` when reached) + glowing `KG LEFT` / `% done` hero readout.
  - **Weekly Check-In (Mon → Mon)** card replacing the old rolling 7-day average: `<` `>` week switcher, net change formatted automatically in `g` (< 1 kg) or `kg` (≥ 1 kg), Start / End / highlighted Week Avg 3-column grid, and integrated bottom water-weight cue (`Droplets` icon).
  - Time-scaled SVG Weight Trend chart in recessed `#0F1015` well with dotted emerald goal line and tap-to-inspect points.
- `client/src/pages/WeightLog.jsx` — OLED canvas, sticky header with recessed `Log / Stats` segmented toggle, swipe-to-switch preserved.
- `client/src/components/cardio/CardioLogView.jsx` — Emerald telemetry rail, emerald activity preset chips, custom `CardioDatePickerModal` popup for quick-log & inline edit, color-coded mono session pills (emerald min, sky km, amber steps).
- `client/src/components/cardio/CardioStatsView.jsx` — 30-day KPI strip, Mon–Sun emerald gradient bar chart with Today highlight, 30-day segmented activity mix, and weekly aggregated trend line (`Weekly Min` / `Distance & Pace`, `1M | 3M | All`).
- `client/src/pages/Cardio.jsx` — OLED canvas, sticky header with recessed `Log / Stats` segmented toggle, swipe-to-switch preserved.

## 4. Next Up
Continue Phase 6.5 Telemetry Dark refactoring on the remaining pages/components (e.g., Exercises, Splits, Settings/Modals) or proceed to Phase 7 polish. Wait for me to paste the next file.
