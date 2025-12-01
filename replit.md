# NeuroClinic - Dr. Tarun Kumar Pandey

## Overview

NeuroClinic is a full-stack web application designed for managing a neurosurgeon's clinic operations. The system handles patient records, visit tracking (in-clinic, video, and telephonic consultations), payment management, and tele-consultation scheduling. Built with a focus on clinical efficiency and medical-grade data accuracy, the application serves two user roles: Doctor (full admin access) and Receptionist/Assistant (operational access without settings management).

The application emphasizes efficient workflows for busy medical practices, with features like automatic free re-consultation within 48 hours, smart follow-up tracking, and comprehensive patient medical history management including chronic conditions, allergies, past surgeries, and family history.

## User Preferences

Preferred communication style: Simple, everyday language.

## MVP Test Credentials

### Email/Password Login
**Doctor Account (Full Admin Access):**
- Email: `doctor@neuroclinic.local`
- Password: `doctor123`
- Role: Doctor
- Permissions: Create/update patients, manage visits, approve tele-consults, update payments

**Receptionist Account (Operational Access):**
- Email: `receptionist@neuroclinic.local`
- Password: `receptionist123`
- Role: Receptionist/Staff
- Permissions: View/create visits, create tele-consult requests, view data (limited admin operations)

See `TEST_CREDENTIALS.md` for detailed role permissions and demo scenarios.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and development server.

**UI Component Library**: Shadcn/ui with Radix UI primitives, following Material Design principles adapted for medical contexts. The design system emphasizes clinical clarity, efficient workflows, trust, and information density suitable for healthcare applications.

**Styling**: Tailwind CSS with custom design tokens for medical aesthetics. The theme system supports light/dark modes with color variables defined in HSL format for consistent theming across components.

**State Management**: 
- TanStack Query (React Query) for server state management with automatic caching, background updates, and optimistic updates
- React Hook Form with Zod validation for form state and validation
- Local component state with React hooks for UI interactions

**Routing**: Wouter for lightweight client-side routing with clean URL patterns for patients, visits, and tele-consultations.

**Key Design Patterns**:
- Component composition with reusable UI primitives from Radix UI
- Form handling with controlled components using react-hook-form
- Optimistic UI updates for better perceived performance
- Responsive design with mobile-first breakpoints

### Backend Architecture

**Runtime**: Node.js with Express.js framework handling HTTP requests and middleware.

**API Design**: RESTful API with JSON payloads, organized around resource-based routes (patients, visits, payments, tele-consults, dashboard).

**Database ORM**: Drizzle ORM for type-safe database operations with schema-first design. Provides automatic type inference from database schemas to TypeScript types.

**Authentication & Session Management**:
- Replit Auth (OpenID Connect) for user authentication
- Express sessions with PostgreSQL session store (connect-pg-simple)
- Role-based access control (doctor vs receptionist roles)
- Session cookies with HTTP-only, secure flags for security

**Key Design Decisions**:
- Shared TypeScript types between client and server via `@shared/schema` module, ensuring type consistency across the stack
- Middleware-based request logging for debugging and monitoring
- Error handling with try-catch blocks returning appropriate HTTP status codes
- Request validation using Zod schemas derived from Drizzle database schemas

**Build Process**: Custom build script using esbuild for server bundling and Vite for client bundling, with selective dependency bundling to optimize cold start times.

### Data Storage

**Database**: PostgreSQL (via Neon serverless driver with WebSocket support for connection pooling).

**Schema Design**:

1. **Users Table**: Stores authentication data (id, email, name, profile image, role) for Replit Auth integration
2. **Patients Table**: Comprehensive patient records including demographics, contact information, medical history (chronic conditions, allergies, past surgeries, family history), government ID, and physical measurements (height, weight, BMI)
3. **Visits Table**: Visit records with type (in-clinic/video/telephonic), status tracking, medical notes (chief complaint, examination, diagnosis, tests, medications), and relationship to patient
4. **Payments Table**: Payment tracking linked to visits with amount, mode (UPI/Cash/Card), status, and UPI app details
5. **Tele-Consult Requests Table**: Scheduling for video/phone consultations with date/time, meeting links, and status
6. **Sessions Table**: PostgreSQL-based session storage for authentication persistence

**Data Relationships**:
- One-to-many: Patient → Visits, Patient → TeleConsultRequests
- One-to-one: Visit → Payment
- Relations defined using Drizzle ORM relations API

**Business Logic**:
- Auto-computed fields: patient age (from date of birth), BMI (from height/weight)
- Free re-consultation logic: visits within 48 hours of first visit are marked as free
- Patient code generation: unique short identifiers for quick lookup
- Next visit date tracking for follow-up reminders

### External Dependencies

**Authentication**: Replit Auth using OpenID Connect protocol for secure user authentication and identity management.

**Database Service**: Neon PostgreSQL serverless database accessed via `@neondatabase/serverless` driver with WebSocket connections.

**UI Component Dependencies**:
- @radix-ui/* packages for accessible, unstyled UI primitives (dialogs, dropdowns, menus, etc.)
- TanStack Query for data fetching and caching
- React Hook Form with Zod for type-safe form validation
- date-fns for date manipulation and formatting
- Lucide React for consistent iconography

**Development Tools**:
- TypeScript for type safety across the entire stack
- Drizzle Kit for database migrations and schema management
- Vite plugins for development experience (error overlay, hot module replacement)

**Session Storage**: connect-pg-simple for PostgreSQL-backed session persistence, ensuring sessions survive server restarts.

**Security**: 
- express-session with secure cookie configuration
- CORS middleware for cross-origin request handling
- Rate limiting capabilities (express-rate-limit dependency present)

**Notable Architectural Choice**: The application uses a monorepo structure with shared types between client and server, enabling end-to-end type safety and reducing runtime errors from API contract mismatches.