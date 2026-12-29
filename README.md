# MokshaMala — Chant • Count • Awaken

A full-stack **108-bead digital Rudraksha Japa Mala** chanting counter built for peaceful daily practice, real historical analytics, customizable themes, and cross-browser account synchronization.

![MokshaMala Logo](frontend/public/mokshamala-logo.jpg)

## Features

- **Interactive 108-Bead Rudraksha Mala** — 108 individual clickable beads around a `348°` arc with a Guru (Meru) bead, quarter-mark collar rings (27, 54, 81), smooth golden active-bead halo, circular progress indicator, pause/resume, undo, reset, and a clockwise golden-wave 108/108 completion ritual.
- **Accurate Counting & Shortcuts** — Double-count guard eliminates accidental rapid touch/click/animation duplicates. Keyboard shortcuts: `Space`/`Enter`/`Arrow` (count), `Z`/`Backspace` (undo), `P` (pause/resume), `F` (fullscreen focus mode), `R` (reset prompt).
- **Mantra Library** — Includes **Radhe Naam (`राधे राधे`)**, Om Namah Shivaya, Hare Krishna Maha Mantra, Om Mani Padme Hum, Gayatri Mantra, So Ham, Om, and Custom Mantra support.
- **Sensory Feedback** — Synthesized Web Audio API wooden bead clicks, singing-bowl completion chord at 108, daily goal chime, and mobile haptic vibration toggle.
- **Scoreboard & Real Analytics** — 12 live dashboard KPIs, Daily Progress, Weekly Performance, Monthly Growth, Mala Completion charts, GitHub-style Consistency Heatmap, and automatic period-over-period improvement metrics powered strictly by real saved data (zero fake stats).
- **Daily Goal System & History** — Presets (`1, 3, 6, 12, 16, 18` malas) plus custom targets, filterable/searchable session archive with editable reflection notes, and JSON/CSV backup & restore.
- **9 Pure Color Themes** — Obsidian Gold, Midnight Indigo, Temple Forest, Saffron Dusk, Plum Twilight, Sandalwood Ivory, Pure Yellow, Pure Pink, and Pure Dark Blue — instant switching from the navbar palette menu or Settings.
- **Secure Login & Login Analytics** — Email/password accounts backed by Spring Boot 4 + MySQL with salted `PBKDF2WithHmacSHA256` password hashing, SHA-256-hashed opaque bearer tokens, active browser tracking, sign-in event history (browser/OS/IP/status), password change (revokes other devices), and real-time cross-browser mala state sync.

## Project Structure

```text
MokshaMala/
├── frontend/          # React + Vite + Tailwind CSS v4 + GSAP + Framer Motion + Recharts
└── backend/login/     # Java 21 + Spring Boot 4 + Spring Data JPA + MySQL
```

## Getting Started

### 1. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Guest chanting works immediately using LocalStorage.

### 2. Backend (`backend/login/`)
Set your MySQL credentials via environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) or create a gitignored `backend/login/src/main/resources/application-local.properties`:
```properties
spring.datasource.password=YOUR_MYSQL_PASSWORD
```
Then run:
```bash
cd backend/login
./mvnw spring-boot:run
```
On Windows PowerShell:
```powershell
cd backend\login
.\mvnw.cmd spring-boot:run
```
Database `login_db` and all tables (`users`, `auth_tokens`, `login_events`, `japa_sessions`, `user_settings`, `active_mala_state`) are created/updated automatically via Hibernate.

### Environment Variables
| Variable | Purpose | Default |
|---|---|---|
| `DB_URL` | MySQL JDBC URL | `jdbc:mysql://localhost:3306/login_db?...` |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | *(empty — set via env or local override)* |
| `PORT` | Backend server port | `8080` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend URLs | `http://localhost:5173,...` |
| `VITE_API_BASE_URL` | Frontend API base URL for production builds | *(empty — uses Vite dev proxy)* |

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS v4, React Router v6, GSAP, Framer Motion, Recharts, Lucide React
- **Backend:** Java 21, Spring Boot 4.1, Spring Data JPA, MySQL
