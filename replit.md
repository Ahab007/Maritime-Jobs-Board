# SeaNews Jobs - Maritime Job Board Platform

## Overview

SeaNews Jobs is a full-stack maritime job board connecting seafarers with shipping companies worldwide. The platform serves two primary user types: **job seekers** (seafarers) and **employers** (shipping companies), each with dedicated interfaces and workflows. The application facilitates job posting, searching, application management, and profile building specific to the maritime industry.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18+ with TypeScript for type safety
- Vite as the build tool and development server
- Wouter for lightweight client-side routing
- React Hook Form with Zod validation for form management

**UI Component System**
- shadcn/ui component library (New York style variant)
- Radix UI primitives for accessible components
- Tailwind CSS for styling with custom design tokens
- Inter font family (Google Fonts) for typography
- Design philosophy: Professional job board aesthetic inspired by LinkedIn/Indeed, prioritizing information density and scanability over visual flair

**State Management**
- TanStack Query (React Query) for server state management
- Custom hooks pattern for authentication (`useAuth`)
- Local state with React hooks for UI state

**Key Frontend Patterns**
- Path aliases for clean imports (`@/`, `@shared/`, `@assets/`)
- Centralized query client configuration with custom fetch wrapper
- Theme provider for light/dark mode support
- Toast notifications for user feedback

### Backend Architecture

**Server Framework**
- Express.js as the HTTP server
- Node.js with TypeScript (ESM modules)
- HTTP server wrapped with express for WebSocket capability

**Authentication & Session Management**
- Replit Auth integration via OpenID Connect (OIDC)
- Passport.js with custom OIDC strategy
- Session storage in PostgreSQL via `connect-pg-simple`
- Cookie-based sessions with configurable security settings
- Role-based access control (employer vs. job seeker)

**API Design**
- RESTful API endpoints under `/api/*`
- Authentication middleware (`isAuthenticated`) for protected routes
- JSON request/response format
- Custom logging middleware for request tracking

**Database Layer**
- Drizzle ORM for type-safe database operations
- PostgreSQL as the primary database
- Schema-first approach with migrations in `/migrations`
- Shared schema definitions between client and server (`@shared/schema`)

### Data Models

**Core Entities**
1. **Users** - Base user accounts with role (employer/jobseeker)
2. **Companies** - Employer profiles with fleet information, vessel types
3. **Job Seeker Profiles** - Seafarer profiles with certifications, experience, CV
4. **Jobs** - Job postings with vessel type, rank, location, salary
5. **Applications** - Job applications with status tracking
6. **Saved Jobs** - Bookmark functionality for job seekers

**Key Enums**
- User roles: employer, jobseeker
- Job types: full_time, contract, temporary, part_time
- Experience levels: entry, junior, mid, senior, executive
- Application statuses: submitted, reviewed, shortlisted, interviewed, offered, rejected, withdrawn

**Maritime-Specific Data**
- Vessel types (container ships, tankers, cruise ships, etc.)
- Maritime ranks (Captain, Chief Engineer, Deck Officer, etc.)
- Certifications (STCW, navigational certificates, etc.)

### File Storage

**Object Storage Service**
- Google Cloud Storage integration via Replit sidecar
- Custom ACL (Access Control List) implementation for file permissions
- Support for public and private file access
- CV/resume upload functionality
- Company logo storage

**Storage Architecture Decisions**
- Centralized storage service abstraction (`ObjectStorageService`)
- Metadata-based ACL policies stored with objects
- Public object search paths for unrestricted assets
- Permission-based access validation (READ/WRITE)

### Build & Deployment

**Production Build Process**
- Custom build script (`script/build.ts`) using esbuild and Vite
- Client-side: Vite production build to `dist/public`
- Server-side: esbuild bundling with selective dependency bundling
- Dependencies bundled for reduced syscalls and faster cold starts

**Development Environment**
- Hot Module Replacement (HMR) via Vite
- Replit-specific plugins for development banner and error overlay
- Development server proxies API requests to Express backend

## External Dependencies

### Third-Party Services

**Authentication**
- Replit Auth (OpenID Connect provider)
- Session management via PostgreSQL

**Cloud Services**
- Google Cloud Storage (via Replit sidecar at `http://127.0.0.1:1106`)
- External account credentials with token-based authentication

**Database**
- PostgreSQL (connection via `DATABASE_URL` environment variable)
- Drizzle Kit for schema migrations

### Key NPM Packages

**Frontend**
- `@tanstack/react-query` - Server state management
- `@radix-ui/*` - Accessible UI primitives (20+ components)
- `wouter` - Lightweight routing
- `react-hook-form` - Form state management
- `zod` - Schema validation
- `date-fns` - Date formatting and manipulation
- `tailwindcss` - Utility-first CSS framework
- `class-variance-authority` - Component variant management

**Backend**
- `express` - Web framework
- `passport` - Authentication middleware
- `drizzle-orm` - Type-safe ORM
- `pg` - PostgreSQL client
- `express-session` - Session middleware
- `openid-client` - OIDC client implementation

**Development**
- `vite` - Build tool and dev server
- `tsx` - TypeScript execution
- `esbuild` - JavaScript bundler
- `drizzle-kit` - Database migration tool

### API Integrations

**Internal APIs**
- `/api/auth/*` - Authentication endpoints (login, logout, user info, role selection)
- `/api/companies/*` - Company CRUD operations
- `/api/jobs/*` - Job listing and management
- `/api/applications/*` - Application submission and tracking
- `/api/saved-jobs/*` - Bookmark management
- `/api/profile/*` - Job seeker profile management

### Environment Configuration

**Required Environment Variables**
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
- `ISSUER_URL` - OIDC issuer URL (defaults to Replit)
- `REPL_ID` - Replit application identifier
- `NODE_ENV` - Environment mode (development/production)
- `PUBLIC_OBJECT_SEARCH_PATHS` - Comma-separated public storage paths