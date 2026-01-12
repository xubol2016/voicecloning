# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

VoiceCloning is a personal voice cloning and text-to-speech web application. It uses Fish Audio API for voice cloning/TTS and is designed for single-user local deployment.

## Development Commands

```bash
npm run dev          # Start development server at http://localhost:3000
npm run build        # Production build
npm run start        # Start production server
npm run lint         # ESLint check
npm run db:generate  # Generate migration files from schema changes
npm run db:migrate   # Run pending migrations
npm run db:push      # Sync database schema directly (dev only, skips migrations)
npm run db:studio    # Open Drizzle Studio for database inspection
```

## Architecture

### Tech Stack
- **Framework**: Next.js 15 (App Router) + React 19
- **Database**: SQLite + Drizzle ORM (WAL mode enabled)
- **Auth**: NextAuth.js with Credentials provider (single-user, password-only)
- **Styling**: Tailwind CSS 4 + Radix UI components
- **External API**: Fish Audio (voice cloning & TTS)

### Route Organization

```
src/app/
├── (auth)/          # Public routes: /setup, /login
├── (dashboard)/     # Protected routes: /, /voices, /tts, /history
└── api/             # REST API endpoints
```

Route groups `(auth)` and `(dashboard)` share different layouts. All routes except auth-related ones are protected by `middleware.ts` (located at project root).

### Core Libraries

| File | Purpose |
|------|---------|
| `lib/auth.ts` | NextAuth config with JWT strategy (30-day expiry) |
| `lib/fish-audio.ts` | Fish Audio API client singleton |
| `lib/db/schema.ts` | Drizzle ORM table definitions |
| `lib/db/index.ts` | Database instance with WAL mode |

### Database Schema

Three tables: `users` (single admin), `voice_models` (Fish Audio model refs), `tts_history` (generation records with optional local audio storage).

Key pattern: Redundant storage of `fishModelId` and `voiceModelTitle` in `tts_history` to preserve data when models are deleted.

### API Design

- `POST /api/auth/setup` - Initial admin user setup
- `GET/POST /api/voices` - List/Create voice models (POST uses multipart FormData)
- `GET/DELETE /api/voices/[id]` - Get/Delete specific voice model
- `POST /api/tts` - Generate speech (returns audio Buffer with `X-History-Id` header)
- `GET/DELETE /api/history` - List/Delete TTS history records
- TTS audio files stored in `./storage/audio/` only when user opts to save

### Data Flow

1. **Voice Creation**: Upload audio → Fish Audio creates model → Store `fishModelId` in DB
2. **TTS Generation**: Text + model ID → Fetch `fishModelId` from DB → Fish Audio TTS → Optional local save → Return audio buffer

## Environment Variables

```bash
FISH_AUDIO_API_KEY=   # Required: Fish Audio API key
NEXTAUTH_SECRET=      # Required: JWT secret (32+ chars)
NEXTAUTH_URL=         # Default: http://localhost:3000
```

## Key Patterns

- Client components (`"use client"`) for interactive UI, server components for data fetching
- `Suspense` boundaries required when using `useSearchParams()` (see `/tts` page)
- Password hashed with bcryptjs (salt: 12)
- Fish Audio model deletion is attempted before local DB deletion (non-blocking on failure)
