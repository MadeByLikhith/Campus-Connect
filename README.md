# CAMPUS CONNECT

> **"ONE PLATFORM. EVERY CAMPUS. EVERY OPPORTUNITY."**  
> *Alternative Tagline: "Discover events. Connect with students. Build your campus network."*

Campus Connect is a production-grade, full-stack cross-college student event discovery and networking platform. It resolves the widespread student problem of fragmented college opportunities—scattered across WhatsApp groups, Telegram channels, Instagram stories, college portals, and notice boards—by centralizing them into one real-time, verified platform.

---

## 🚀 Key Features

### 1. Cross-College Event Discovery & Filtering
- **Unified Event Feed**: Discover hackathons, coding contests, technical masterclasses, cultural fests, sports tourneys, and academic conferences from verified universities.
- **Smart Filtering & URL Sync**: Filter by discipline (`TECHNICAL`, `CULTURAL`, `ACADEMIC`, `SPORTS`, `CAREER`, `SOCIAL`), campus, in-person vs. virtual, and date. Filter states are cleanly mirrored in shareable URL query parameters (`/events?category=TECHNICAL&mode=online`).
- **Debounced Instant Search**: Full-text searching across event titles, descriptions, categories, venues, cities, and host colleges.
- **IST & Indian Timezone Handling**: Displays all event dates, start times, and registration deadlines in Indian Standard Time (IST) with active live countdown timers (`2d 05h 32m`).

### 2. Internal RSVP & Registration Management
- **1-Click Internal RSVP**: Instant registration with real-time seat tracking and capacity enforcement (`max_participants`).
- **Registration States**: Dynamic badges for `REGISTRATION OPEN`, `REGISTRATION CLOSED`, `HAPPENING NOW`, `COMPLETED`, `CANCELLED`, and `FULL`.
- **Cancellation & Notifications**: Students can cancel their RSVPs to free seats. If an organizer cancels an event, all registered attendees receive instant notifications.
- **External Registration Support**: Supports official external registration forms (Unstop, Devfolio, Google Forms, official websites).

### 3. Student Identity & Cross-Campus Networking
- **Student Profile**: Showcases academic degree, branch, current year, graduation year, bio, skills, and interests.
- **Peer Directory**: Search students by name, college, branch, and specific tech skills (React, Python, Machine Learning, UI/UX, etc.).
- **Connection System**: Send connection requests, accept or reject incoming invitations, and manage your network across universities.
- **Privacy Protections**: Public student profiles strictly conceal private email addresses and uploaded identity verification documents.
- **Student Verification Badge**: Verified students display the official `✓ VERIFIED CAMPUS` badge.

### 4. Real-Time Communications & Notifications
- **Live Event Posting**: When an organizer publishes a new event, it immediately broadcasts across currently connected browsers and appears at the top of feeds without requiring manual page refresh.
- **Direct Student Messaging**: Low-latency 1-on-1 chat between connected students for hackathon team formation and project collaboration.
- **Smart Rule-Based Event Alerts**: Automatically notifies students when newly published events match their profile interests, skills, or college campus.
- **Community Discussions**: Live discussion thread on event details pages with author comment deletion.

### 5. Campus Administration & Moderation
- **Platform Analytics**: Real-time metrics for total users, verified students, registered colleges, published events, upcoming events, and RSVPs.
- **College Campus Verification**: Administrators verify and endorse authentic university chapters.
- **Student ID Moderation**: Verification workflow for reviewing student identity cards.
- **Event Moderation**: Flagged event reporting pipeline (`Spam`, `Fake event`, `Inappropriate content`, `Incorrect info`) allowing admin dismissal or immediate event cancellation.
- **Platform Announcements**: Broadcast real-time announcements to all students.

---

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide React icons, Canvas Confetti
- **Backend / Database**: Supabase PostgreSQL, Supabase Auth, Supabase Storage, Supabase Realtime
- **Resilient Dual-Mode Engine**: Operates seamlessly both with live Supabase credentials and in persistent local database mode for offline hackathon presentations or zero-config grading!

---

## 📁 Project Structure

```
Campus Connect/
├── public/
│   └── favicon.svg               # Campus Connect brand favicon
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   └── ProtectedRoute.tsx # Route guard for auth, verification, onboarding, admin
│   │   ├── common/
│   │   │   ├── GlobalSearchModal.tsx # Cmd+K modal search across events, students, colleges
│   │   │   └── Ticker.tsx         # Continuous marquee ticker with yellow separators
│   │   ├── events/
│   │   │   └── EventCard.tsx      # Neobrutalist event card with verified campus badge
│   │   ├── layout/
│   │   │   ├── AppHeader.tsx      # Topbar with global search, notifications bell, profile menu
│   │   │   ├── AppLayout.tsx      # App wrapper with sidebar and mobile nav
│   │   │   ├── AppSidebar.tsx     # Desktop sticky navigation with brutalist active styling
│   │   │   ├── Footer.tsx         # Comprehensive footer with community links
│   │   │   ├── MobileBottomNav.tsx# Mobile sticky bottom navigation
│   │   │   ├── Navbar.tsx         # Landing page header
│   │   │   └── PublicLayout.tsx   # Marketing & legal pages layout
│   │   ├── students/
│   │   │   └── StudentCard.tsx    # Student discovery card with dynamic connection states
│   │   └── ui/
│   │       ├── Avatar.tsx         # Avatar with deterministic initials & color generator
│   │       ├── Badge.tsx          # Neobrutalist badges (Verified, Category, Status)
│   │       ├── Button.tsx         # Retro brutalist button with 2-4px offset shadow
│   │       ├── ConfirmModal.tsx   # Confirmation dialog for RSVP, cancel, logout
│   │       ├── EmptyState.tsx     # Meaningful empty states with friendly action triggers
│   │       ├── Input.tsx          # Accessible labeled text input
│   │       ├── Modal.tsx          # Accessible modal with scroll lock & escape handling
│   │       ├── Select.tsx         # Accessible dropdown with chevron
│   │       ├── Skeleton.tsx       # Loading skeletons for cards & lists
│   │       └── Textarea.tsx       # Accessible multiline textarea
│   ├── context/
│   │   ├── AuthContext.tsx        # Authentication, session persistence, onboarding checks
│   │   ├── NotificationContext.tsx# Real-time notification subscriber and unread counters
│   │   └── ToastContext.tsx       # Toast notifications
│   ├── lib/
│   │   ├── localDb.ts             # Initial verified campus colleges, skills, and events
│   │   ├── offlineStore.ts        # localStorage-backed offline demo store
│   │   ├── profileConstants.ts    # Profile form options and constants
│   │   ├── supabase.ts            # Centralized Supabase client and broadcast bus
│   │   └── utils.ts               # IST date formatting, countdowns, deterministic avatar
│   ├── pages/
│   │   ├── admin/
│   │   │   └── AdminDashboard.tsx # Platform metrics, student verification, moderation
│   │   ├── auth/
│   │   │   ├── AuthCallback.tsx   # OAuth and email confirmation callback handler
│   │   │   ├── ForgotPassword.tsx # Password reset request
│   │   │   ├── Login.tsx          # Real login with verification check & dev demo presets
│   │   │   ├── ResetPassword.tsx  # Password reset update form
│   │   │   ├── Signup.tsx         # Signup with inline field validations
│   │   │   └── VerifyEmail.tsx    # Email verification barrier screen with resend
│   │   ├── colleges/
│   │   │   └── CollegeDetails.tsx # Campus page with hosted events & enrolled students
│   │   ├── connections/
│   │   │   └── Connections.tsx    # Tabs for connections, sent requests, received invites
│   │   ├── discover/
│   │   │   └── Discover.tsx       # Student directory search & skill filters
│   │   ├── events/
│   │   │   ├── CreateEvent.tsx    # Comprehensive event creation form with validation
│   │   │   ├── EditEvent.tsx      # Event editor for organizers & admins
│   │   │   ├── EventDetails.tsx   # Detailed event view with IST countdown, RSVP, comments
│   │   │   └── Events.tsx         # Discovery listing with category tabs & filter drawer
│   │   ├── legal/
│   │   │   ├── Guidelines.tsx     # Community guidelines
│   │   │   ├── Privacy.tsx        # Privacy policy with College ID privacy guarantee
│   │   │   └── Terms.tsx          # Terms of service
│   │   ├── messages/
│   │   │   └── Messages.tsx       # Real-time 1-on-1 student chat
│   │   ├── notifications/
│   │   │   └── Notifications.tsx  # Notification history and mark-as-read
│   │   ├── opportunities/
│   │   │   └── Opportunities.tsx  # Internships, fellowships, and research opportunities
│   │   ├── profile/
│   │   │   ├── Profile.tsx        # Own profile with stats, skills, and editor modal
│   │   │   └── StudentProfile.tsx # Public peer profile with privacy protections
│   │   ├── settings/
│   │   │   └── Settings.tsx       # Alert preferences, privacy toggles, security
│   │   ├── Dashboard.tsx          # Command center with real counters and live event feeds
│   │   ├── Landing.tsx            # High-impact landing page with hero, ticker, FAQ, etc.
│   │   ├── NotFound.tsx           # 404 "CAMPUS NOT FOUND" page
│   │   └── Onboarding.tsx         # 4-step student onboarding flow
│   ├── services/
│   │   ├── adminService.ts        # Admin actions & stats
│   │   ├── authService.ts         # Authentication, signup, login, email verification
│   │   ├── certificateService.ts  # Certificate uploads & management (with local fallback)
│   │   ├── collegeService.ts      # Colleges, skills, and interests lookup
│   │   ├── connectionService.ts   # Networking connections
│   │   ├── dbStore.ts             # Persistent database repository & smart event matcher
│   │   ├── eventService.ts        # Event CRUD, poster upload, RSVP, comments, reporting
│   │   ├── messageService.ts      # Real-time messages & conversations
│   │   ├── notificationService.ts # Notification management
│   │   └── profileService.ts      # Profile CRUD, student search, avatar uploads
│   ├── types/
│   │   └── index.ts               # Complete TypeScript domain models
│   ├── App.tsx                    # Router definition
│   ├── index.css                  # Tailwind styles and retro scrollbars
│   ├── main.tsx                   # App bootstrapper
│   └── vite-env.d.ts              # Vite environment typings
├── supabase/
│   ├── migrations/
│   │   ├── 20261008_add_preferred_location_and_verification.sql
│   │   └── 20261008_fix_messaging_rls_and_performance.sql
│   ├── auth_and_verification_hardening.sql
│   ├── certificates_setup.sql
│   ├── create_admin_account_direct.sql
│   ├── create_dedicated_admin.sql
│   ├── delete_account_rpc.sql
│   ├── schema.sql                 # Complete PostgreSQL schema with RLS, triggers, indexes
│   ├── seed.sql                   # Verified colleges, skills, and interests seed data
│   ├── set_admin.sql
│   ├── storage_setup.sql          # Storage buckets & RLS policies
│   └── verification_and_attendance_setup.sql
├── .env.example                   # Environment configuration template
├── LICENSE                        # MIT License
├── tailwind.config.js             # Brand colors, typography, retro offset shadows
└── vite.config.ts                 # Vite bundler configuration
```

---

## ⚡ Quick Start (Local Setup)

### 1. Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/MadeByLikhith/Campus-Connect.git
cd Campus-Connect

# Install dependencies
npm install
```

### 3. Environment Setup
Copy the `.env.example` file to `.env`:
```bash
cp .env.example .env
```
Inside `.env`, populate your Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
VITE_DISABLE_SUPABASE=false
```
*(Note: Leave the Supabase keys blank or set `VITE_DISABLE_SUPABASE=true` to run in persistent `localStorage` offline demo mode without any database setup.)*

### 4. Running the Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:5173`.

### 5. Production Build
```bash
npm run build
npm run preview
```

---

## 🗄 Supabase Setup Instructions

If deploying with Supabase cloud:

1. Create a new project at [supabase.com](https://supabase.com).
2. Go to the **SQL Editor** in your Supabase Dashboard.
3. Open `supabase/schema.sql` from this repository, paste the entire SQL contents into the query editor, and run it. This will automatically configure:
   - All database tables (`profiles`, `colleges`, `events`, `event_registrations`, `event_bookmarks`, `event_comments`, `notifications`, `connections`, `conversations`, `messages`, `event_reports`, `platform_announcements`).
   - Row Level Security (RLS) policies for complete data protection.
   - Database triggers for automatic profile creation on user signup.
   - Realtime publication on `events`, `notifications`, `connections`, and `messages`.
4. (Optional) Run `supabase/seed.sql` to seed standard colleges, skills, and interests.
5. Run the additional SQL setup scripts as needed:
   - `supabase/storage_setup.sql` — creates Storage buckets (`avatars` public, `event-posters` public, `college-id-verification` private) and RLS policies.
   - `supabase/certificates_setup.sql`
   - `supabase/verification_and_attendance_setup.sql`
   - `supabase/auth_and_verification_hardening.sql`
   - `supabase/delete_account_rpc.sql`
   - `supabase/migrations/20261008_add_preferred_location_and_verification.sql`
   - `supabase/migrations/20261008_fix_messaging_rls_and_performance.sql`
6. To create or promote an admin account in Supabase, edit the placeholder email/password in `supabase/create_admin_account_direct.sql` or `supabase/set_admin.sql` (never commit real passwords) and run it in the SQL Editor.
7. In **Authentication -> URL Configuration**, add your application URL (e.g. `http://localhost:5173/auth/callback`) to the **Redirect URLs**.

---

## 🔒 Security & Privacy Implementation

- **Row Level Security (RLS)**: Strictly enforced policies ensure students can only edit their own profiles, cancel their own RSVPs, and delete their own comments.
- **College ID Privacy Protection**: Uploaded student ID cards are encrypted, marked strictly private, and accessible only to verified administrators. Public APIs never return or expose ID card documents or private student email addresses.
- **No Sensitive Frontend Leaks**: Service role keys are never exposed in client code.
- **Duplicate Constraints**: Database unique keys prevent duplicate RSVPs, duplicate bookmarks, and duplicate connection requests.

---

## 🎨 Visual Identity

- **Palette**:
  - `BLACK`: `#0A0A0A`
  - `WHITE`: `#FFFFFF`
  - `ELECTRIC BLUE`: `#4F78FF`
  - `BRIGHT YELLOW`: `#FFC83D`
  - `PURPLE`: `#A855F7`
  - `GREEN`: `#22C55E`
- **Brutalist / Modern Campus Startup Aesthetic**:
  - 2px - 3px solid black outlines
  - Crisp offset black drop shadows (`shadow-retro`)
  - 2–4px hover lift and pressed effects on all primary action buttons
  - Bold uppercase headings with Space Grotesk / Plus Jakarta Sans typography
  - Infinite horizontal ticker marquee with yellow separator dots

---

## 🧪 Offline Demo Credentials

When running in offline demo mode (`VITE_DISABLE_SUPABASE=true` or blank Supabase env vars):

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Student** | `rahul.kumar@vignan.org` | `demo1234` | Full student profile with B.Tech, skills, RSVPs |
| **Admin** | `admin@campusconnect.com` | `demo1234` | Full access to `/admin` dashboard & moderation |
| **New User** | *(Any valid email)* | *(Min 8 chars)* | Creates a local account and launches onboarding |

*(For live Supabase deployments, set your own strong admin password in `supabase/create_admin_account_direct.sql` or promote an existing user via `supabase/set_admin.sql`, and optionally set `VITE_ADMIN_EMAILS` / `VITE_DEMO_ADMIN_PASSWORD` in your local `.env`.)*

---

Built with pride for students and colleges.
