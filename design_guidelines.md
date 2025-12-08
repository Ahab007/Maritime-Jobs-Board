# Maritime Jobs Platform Design Guidelines

## Design Approach
**System-Based with Professional Job Board Reference**
Primary inspiration: LinkedIn, Indeed, and professional recruitment platforms
Rationale: Job boards prioritize information density, scanability, and efficient user flows over visual flair. Users need to quickly post, search, and apply for positions.

## Typography System

**Font Families**
- Headings: Inter (Google Fonts) - weights 600, 700
- Body: Inter - weights 400, 500
- Use consistent, professional sans-serif throughout

**Hierarchy**
- H1 (Page Titles): text-4xl font-bold
- H2 (Section Headers): text-2xl font-semibold
- H3 (Card Titles, Job Titles): text-xl font-semibold
- H4 (Subsections): text-lg font-medium
- Body: text-base
- Metadata (dates, locations, company): text-sm
- Labels: text-xs font-medium uppercase tracking-wide

## Layout System

**Spacing Primitives**
Core units: 2, 4, 6, 8, 12, 16, 20
- Component padding: p-4 to p-6
- Section spacing: py-12 to py-20
- Card gaps: gap-4 to gap-6
- Form field spacing: space-y-4

**Grid Structure**
- Container: max-w-7xl mx-auto px-4
- Two-column layouts: Split 2/3 (content) and 1/3 (sidebar filters)
- Job cards grid: grid-cols-1 md:grid-cols-2 gap-6
- Company grid: grid-cols-1 md:grid-cols-3 gap-6

## Component Library

### Navigation
**Employer/Job Seeker Toggle**
- Fixed top navigation with role switcher
- Logo left, navigation center, account/post job right
- Mobile: Hamburger menu with full-screen overlay

### Job Listings
**Card Design**
- Shadow elevation (shadow-md hover:shadow-lg)
- Company logo thumbnail (48x48 rounded)
- Job title prominent with company name below
- Metadata row: location, vessel type, employment type (badges/pills)
- Salary range if available
- Quick apply button + save icon
- Hover state lifts card slightly

**List View Alternative**
- Horizontal layout for dense information display
- Logo | Job Details | Metadata | Actions

### Search & Filters
**Sticky Sidebar (Desktop)**
- Fixed position filters on left (w-64)
- Sections: Location, Vessel Type, Position, Experience, Salary Range
- Checkbox groups with counts
- Clear filters button
- Applied filters shown as removable pills above results

**Mobile Filters**
- Bottom sheet overlay triggered by filter button
- Scrollable with apply/clear actions

### Application Forms
**Multi-step Process**
- Step indicator at top (1/3, 2/3, 3/3)
- Large form fields with clear labels above
- CV upload: Drag-and-drop zone with file preview
- Cover letter: Textarea (h-40)
- Progress saved indicator
- Back/Continue navigation

### Company Profiles
**Header Section**
- Company logo (large, 120x120)
- Company name, fleet size, founded year
- Follow/Contact buttons
- Banner image behind (h-48 with overlay)

**Content Tabs**
- About, Jobs, Fleet, Reviews (if applicable)
- Tab content with generous padding (p-8)

### Dashboards
**Employer Dashboard**
- Statistics cards row (grid-cols-4): Active Jobs, Total Applications, Views, Shortlisted
- Recent applications table
- Quick post job action

**Job Seeker Dashboard**
- Application status cards (grid-cols-3): Active, Shortlisted, Archived
- Saved jobs section
- Profile completion prompt

## Icons
Use Heroicons (outline for UI chrome, solid for emphasis)
Key icons: briefcase, ship, location-marker, calendar, document, user-circle, search, filter

## Forms & Inputs
**Consistent Implementation**
- Labels: text-sm font-medium mb-2
- Inputs: rounded-lg border px-4 py-3 text-base
- Focus: ring-2 offset-2
- Error states: border-red with message below
- Checkboxes/Radio: rounded with proper touch targets (min-h-5 min-w-5)
- Select dropdowns: Custom styled with chevron icon

## Accessibility
- All interactive elements min 44x44px touch target
- Focus visible on all inputs and buttons
- ARIA labels for icon-only buttons
- Skip navigation link
- Form validation with clear error messages
- Alt text for company logos and images

## Images

**Hero Section (Homepage)**
Large hero image (h-96) showing maritime professionals or vessels at sea
Subtle gradient overlay for text contrast
Centered search bar overlaid on hero with blurred background panel

**Job Listings**
Company logos required (uploaded by employers)
Optional: Featured job listings can include header images

**Company Profiles**
Company banner image (16:5 ratio, h-48)
Company logo (square, 120x120)
Fleet images in gallery format (grid-cols-3)

**Empty States**
Illustration or simple iconography for "no jobs found", "no applications yet"

## Page-Specific Layouts

**Homepage**
- Hero with search (h-96)
- Featured jobs section (grid-cols-3, 6 cards)
- Browse by vessel type (grid-cols-4, icon cards)
- Top companies (grid-cols-6, logo grid)
- How it works (3-column feature cards)

**Search Results**
- Two-column: Filters (w-64) | Results (flex-1)
- Sticky filters on scroll
- Sort dropdown top-right
- Pagination at bottom

**Job Detail**
- Two-column: Job info (w-2/3) | Application panel (w-1/3 sticky)
- Company card within application panel
- Similar jobs at bottom (grid-cols-3)

**Application Process**
- Centered single-column (max-w-2xl)
- Step indicator
- Large, clear form fields
- Persistent bottom bar with navigation

This design prioritizes efficient job discovery, clear information hierarchy, and professional credibility suitable for the maritime recruitment industry.