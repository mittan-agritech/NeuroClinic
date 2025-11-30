# NeuroClinic Design Guidelines

## Design Approach

**Selected Approach:** Design System - Material Design adapted for medical context

**Justification:** This is a utility-focused, information-dense medical application where efficiency, clarity, and trust are paramount. Material Design provides the structured component library and clear information hierarchy needed for clinical workflows while maintaining professional credibility.

**Key Principles:**
- **Clinical Clarity:** Every element serves a functional purpose with no visual distractions
- **Efficient Workflows:** Minimize clicks and cognitive load for staff performing repetitive tasks
- **Trust & Professionalism:** Clean, medical-grade aesthetic that inspires confidence
- **Information Density:** Display maximum relevant data without overwhelming users

## Typography

**Font Family:** Inter (primary), System UI (fallback)

**Hierarchy:**
- Page Headers: text-3xl font-bold (Dashboard, Patient Directory)
- Section Headers: text-xl font-semibold (Today's Visits, Patient Information)
- Card Titles/Patient Names: text-lg font-medium
- Subsection Labels: text-sm font-semibold uppercase tracking-wide
- Body Text: text-base font-normal
- Metadata/Secondary Info: text-sm font-normal
- Small Labels/Badges: text-xs font-medium

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12, 16

**Container Strategy:**
- Main content: max-w-7xl mx-auto px-6
- Patient cards grid: grid gap-4 (mobile) to gap-6 (desktop)
- Form layouts: max-w-4xl with consistent p-6 on cards
- Sidebar navigation (if used): w-64 fixed

**Grid Patterns:**
- Dashboard visit cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Patient directory table: Full-width responsive table
- Patient profile tabs: Single column with nested multi-column for metadata
- Form fields: grid-cols-1 md:grid-cols-2 for paired inputs

## Component Library

### Navigation
- **Top Navigation Bar:** Fixed header with clinic logo, user profile dropdown (role badge visible), logout
- **Breadcrumbs:** For deep navigation (Patient Directory > Patient Card > Visit Details)

### Dashboard Cards
- **Visit Cards:** Elevated cards (shadow-md) with clear sections:
  - Header: Patient name (text-lg font-medium), age, patient code (text-sm)
  - Visit type badge with icon (Video/Phone/In-clinic)
  - Time display (text-base font-semibold)
  - Status dropdown (prominent, easy to change)
  - Payment banner strip showing amount, mode, status
  - Quick action buttons at bottom (Mark Paid, View Details)

### Status Indicators
- **Status Badges:** Rounded-full px-3 py-1 text-xs font-medium
- **Payment Banners:** Full-width colored strips (subtle background, not loud) with text-sm showing payment details
- **Free Re-consultation Badge:** Distinctive badge with icon, text-xs uppercase

### Data Tables
- **Patient Directory:** Clean table with hover states
  - Headers: text-xs font-semibold uppercase tracking-wide
  - Rows: text-sm with py-4 spacing, dividers between rows
  - Search bar: Prominent at top with filters in dropdown

### Forms & Inputs
- **Text Inputs:** border rounded-lg px-4 py-2 with clear labels above (text-sm font-medium mb-2)
- **Dropdowns/Selects:** Same styling as text inputs
- **Textareas:** For notes/complaints, min-h-32
- **Grouped Inputs:** Related fields grouped with subtle background or border

### Patient Profile
- **Header Section:** Full-width with key patient info in grid-cols-2 md:grid-cols-4
- **Tabs:** Underlined active state, text-sm font-medium, mb-6 below tabs
- **Visit Timeline:** Vertical timeline with connecting lines, each visit as expanded card
- **Medication Cards:** List items with drug name prominent, dosage/frequency in smaller text

### Modals & Overlays
- **Confirmation Dialogs:** Centered, max-w-md, p-6
- **Full Visit Details:** Slide-over panel from right (w-full md:w-2/3 lg:w-1/2)

### Buttons
- **Primary Actions:** px-6 py-2.5 rounded-lg font-medium
- **Secondary Actions:** Outlined variant with border-2
- **Icon Buttons:** p-2 rounded-lg for quick actions
- **Danger Actions:** For cancellations/deletions

### File Attachments
- **Upload Area:** Dashed border, p-8, center-aligned with upload icon
- **Attachment List:** Grid of thumbnails for images, file icons for PDFs, text-xs filename below

## Dashboard Specific Layout

**Top Section:** 
- Greeting + Date (text-2xl font-bold with text-base date)
- Quick stats row: grid-cols-3 gap-4 showing total visits today, pending payments, upcoming teleconsults

**Main Section:**
- "Today's Visits" header with filter/sort options
- Patient cards grid as defined above
- Empty state with illustration if no visits

**Side Panel (desktop) or Accordion (mobile):**
- "Expected Revisits Tomorrow" section
- Count badge (text-3xl font-bold)
- List of patient names with text-sm
- Teleconsult count below

## Patient Card Page Layout

**Hero Section:**
- Patient name (text-3xl font-bold), patient code
- Key metadata grid: Age, Gender, Blood Group, BMI (auto-calculated), Contact

**Tabs Section:**
- Overview: Next visit date prominent, chronic conditions, allergies in cards
- Visits: Timeline view with all visits
- Medications: Current and past medications in structured cards
- Tests & Attachments: Grid of attachments with preview capability

## Forms Design

**Visit Creation/Edit:**
- Two-column layout for efficiency
- Chief Complaint: Full-width textarea at top
- Examination fields in logical groups with group headers
- Medication entry: Repeatable field group with + Add Medication button
- Attachment upload at bottom

**Patient Registration:**
- Multi-step or single long form with clear sections
- Demographics, Contact Info, Medical History, Identification as distinct sections with section headers

## Tele-Consult Request Screen

- List view with cards showing request details
- Status badges prominent
- Action buttons (Approve, Reschedule, Cancel) aligned right
- Meeting link/instructions displayed when approved

## Images

**No large hero images** - this is a functional medical application, not marketing
**Small supporting images:**
- Empty state illustrations for "No visits today" - simple line drawing
- Patient avatar placeholders (medical-themed icons or initials)
- Small icons throughout for visit types, payment modes (use Heroicons)

## Responsive Behavior

- **Desktop (lg:):** Multi-column grids, side panels visible
- **Tablet (md:):** 2-column grids, collapsible side panels
- **Mobile:** Single column, hamburger menu, bottom navigation for main sections, full-width cards

## Accessibility

- High contrast for medical data readability
- Clear focus states on all interactive elements
- Screen reader labels for status badges and icons
- Keyboard navigation for all forms and tables
- Proper ARIA labels for dynamic content (status changes, payment updates)