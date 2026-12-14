# Lead Management CRM --- Product Requirements & Development Specification

## 1. Project Overview

Build a responsive, modern Lead Management CRM with two separate
role-based dashboards:

1.  **Admin Dashboard** --- complete visibility and control over leads,
    employees, assignments, follow-ups, reports, calendar, and activity
    logs.
2.  **Employee Dashboard** --- access only to leads assigned to the
    logged-in employee, with the ability to manage lead status and
    follow-ups for those assigned leads.

The application will use Google Sheets as the lead source, Supabase as
the application database and authentication layer, and a modern
interface inspired by the visual language and interaction patterns of
Manychat. The design should feel polished, friendly, fast, and
animation-rich without becoming distracting.

### Core technology

-   Frontend: Next.js (App Router) + React + TypeScript
-   Styling: Tailwind CSS
-   UI components: shadcn/ui (or equivalent accessible component system)
-   Icons: Lucide React
-   Backend / Database: Supabase (PostgreSQL)
-   Authentication: Supabase Auth
-   Server-side operations: Next.js Server Actions and/or Route Handlers
-   Calendar: FullCalendar or an equivalent React calendar library
-   Charts: Recharts
-   Animations: Framer Motion
-   Lead source: Google Sheet published to the web (CSV export endpoint
    or Google Sheets API)
-   Deployment target: Vercel

Use current stable package versions at implementation time. Keep the
project modular, typed, secure, and maintainable.

------------------------------------------------------------------------

## 2. Main Objectives

-   Import leads from a published Google Sheet.
-   Store synchronized leads in Supabase so that the app can securely
    assign and manage them.
-   Allow admins to view, create, edit, assign, reassign, and delete
    leads.
-   Allow employees to see only leads assigned to them.
-   Track lead status, follow-up date/time, follow-up notes/messages,
    and lead history.
-   Provide calendar-based lead and follow-up management.
-   Highlight upcoming and overdue follow-ups.
-   Provide reports for admins and individual employees.
-   Maintain an activity timeline showing which employee performed which
    action and when.
-   Celebrate successful lead closures with a polished
    "Congratulations!" animation.
-   Make the experience fully responsive for desktop, tablet, and
    mobile.

------------------------------------------------------------------------

## 3. User Roles & Permissions

### 3.1 Admin

Admin has full access to the CRM.

Admin permissions: - View all leads from all sources. - View leads by
employee, status, source, date, and other filters. - Create a lead
manually. - Edit lead details. - Delete or archive a lead. - Assign a
lead to an employee. - Reassign a lead to another employee. - Change
lead status. - View and edit follow-up messages/notes. - Create, edit,
reschedule, and cancel follow-ups. - View all follow-ups in calendar
format. - View upcoming, overdue, and completed follow-ups. - View all
employee reports and overall reports. - View employee activity logs. -
Add, deactivate, or reactivate employee accounts (subject to
implementation permissions). - Configure lead statuses and other CRM
settings where appropriate. - Trigger or run Google Sheet
synchronization. - View sync history and failed imports.

### 3.2 Employee

Employees have restricted access.

Employee permissions: - View only leads assigned to their own user
account. - Open the details of their assigned leads. - Update permitted
lead fields. - Change lead status using the allowed status list. - Add
follow-up messages, call notes, and internal notes. - Create a new
follow-up with date and time. - Edit or reschedule their own
follow-ups. - Mark follow-ups as completed. - View their own calendar. -
View their own upcoming and overdue follow-ups. - View their personal
performance report. - View their own activity history if enabled.

Employee restrictions: - Cannot view unassigned leads. - Cannot view
another employee's leads. - Cannot assign or reassign leads. - Cannot
delete leads. - Cannot access the admin dashboard, employee management,
global reports, or global activity feed. - Cannot change ownership or
import settings. - Must not be able to bypass these restrictions by
changing URLs, query parameters, API requests, or browser state.

**Important:** Enforce permissions on the server and through Supabase
Row Level Security (RLS). Hiding UI elements is not sufficient security.

------------------------------------------------------------------------

## 4. Application Structure & Navigation

### 4.1 Admin navigation

Recommended sidebar:

1.  Overview
2.  All Leads
3.  Lead Calendar
4.  Follow-ups
5.  Employees
6.  Reports
7.  Activity Logs
8.  Google Sheets Sync
9.  Settings
10. Logout

### 4.2 Employee navigation

Recommended sidebar:

1.  My Dashboard
2.  My Leads
3.  My Calendar
4.  My Follow-ups
5.  My Reports
6.  My Activity
7.  Profile
8.  Logout

The employee interface must never show global lead counts or another
employee's information unless it is explicitly aggregated and approved
by the admin. Default to showing only the employee's own data.

------------------------------------------------------------------------

## 5. Dashboard Requirements

### 5.1 Admin Overview

Display summary cards: - Total Leads - New Leads - Unassigned Leads -
Assigned Leads - In Progress - Follow-up Due Today - Overdue
Follow-ups - Won / Closed Leads - Lost Leads - Conversion Rate

Dashboard widgets: - Leads received over time. - Leads by status. -
Leads by source. - Employee-wise lead distribution. - Employee-wise
conversion performance. - Upcoming follow-ups. - Overdue follow-ups. -
Recent activity. - Recent Google Sheet sync status.

Filters: - Today - Yesterday - Last 7 days - Last 30 days - This month -
Custom date range - Employee - Lead source - Lead status

All dashboard figures and charts must be calculated from database
records and respect the selected date range and filters.

### 5.2 Employee Dashboard

Show only the logged-in employee's records: - My Total Leads - New Leads
Assigned - Leads In Progress - Follow-up Due Today - Upcoming
Follow-ups - Overdue Follow-ups - Won Leads - Lost Leads - My Conversion
Rate

Widgets: - My lead status distribution. - My follow-ups for the next 7
days. - My recent leads. - My recent activity. - My monthly performance
trend.

Never expose global employee comparisons or another employee's data in
this dashboard.

------------------------------------------------------------------------

## 6. Lead Management

### 6.1 Lead fields

Create a flexible lead model with these suggested fields:

  -----------------------------------------------------------------------
  Field                   Type                    Notes
  ----------------------- ----------------------- -----------------------
  id                      UUID                    Primary key

  external_id             Text                    Unique identifier from
                                                  Google Sheet, if
                                                  available

  name                    Text                    Lead/customer name

  phone                   Text                    Phone number

  email                   Text                    Optional

  company                 Text                    Optional

  source                  Text                    Google Sheet, Facebook,
                                                  Website, Referral, etc.

  campaign                Text                    Optional campaign name

  platform                Text                    Optional platform

  message                 Text                    Original
                                                  enquiry/message

  status                  Enum/Text               Current lead status

  assigned_to             UUID                    Employee user ID;
                                                  nullable

  created_at              Timestamp               Lead creation/import
                                                  date

  updated_at              Timestamp               Last update

  last_contacted_at       Timestamp               Last contact time

  next_follow_up_at       Timestamp               Next scheduled
                                                  follow-up

  closed_at               Timestamp               When lead was won/lost

  closed_reason           Text                    Optional reason

  notes                   Text                    Optional summary

  sheet_row_number        Integer                 Optional source row
                                                  reference

  raw_source_data         JSONB                   Optional original row
                                                  payload
  -----------------------------------------------------------------------

Add fields only when needed; avoid duplicating information
unnecessarily. Phone and external ID should be normalized before
matching duplicates.

### 6.2 Lead status

Provide configurable statuses. Initial suggested statuses:

1.  New
2.  Assigned
3.  Contacted
4.  Interested
5.  Follow-up Required
6.  Not Reachable
7.  Qualified
8.  Won / Closed
9.  Lost
10. On Hold

Use clear colors and labels. Admin may configure the list, but status
changes must be validated on the server.

When a lead becomes **Won / Closed**: - Save `closed_at`. - Record the
status change in lead history and activity logs. - Show a celebratory
animation and message: **"Congratulations! Lead Closed
Successfully!"** - Use subtle confetti or a success animation. - Avoid
repeatedly showing the celebration on every page load. Trigger it only
after a successful status transition to Won. - Respect reduced-motion
accessibility settings.

When a lead is reopened, preserve the prior closure event in history and
clear or update the current closed state appropriately.

### 6.3 Lead list view

Admin lead table: - Lead name - Phone - Source - Campaign - Status -
Assigned employee - Last contacted - Next follow-up - Created date -
Actions

Employee lead table: - Show the same relevant fields, except employee
assignment controls. - Only include leads where `assigned_to` equals the
authenticated employee ID.

Features: - Search by name, phone, email, or lead ID. - Filter by
status, source, employee (admin only), and date. - Sort by newest,
oldest, next follow-up, and status. - Pagination or server-side infinite
scrolling. - Bulk assignment for admins. - Bulk status updates only if
safe and explicitly supported. - Export CSV for admins; employee export
only for their own assigned leads if enabled. - Empty, loading, error,
and no-results states.

### 6.4 Lead details panel

Clicking a lead opens a detail page or right-side drawer containing: -
Lead information - Current status - Assigned employee (admin only can
change) - Source and campaign - Original enquiry - Follow-up history -
Notes and messages - Activity timeline for that lead - Next follow-up -
Quick actions

Quick actions: - Update status - Add follow-up - Add note - Edit lead -
Mark follow-up complete

All changes must be saved to Supabase and recorded in the activity log.

------------------------------------------------------------------------

## 7. Google Sheets Integration

Google Sheet is the source of incoming leads.

### 7.1 Source setup

The admin will provide a Google Sheets "Publish to web" link. Prefer a
published CSV endpoint for simple read-only imports. If the sheet is
private or needs controlled access, use the Google Sheets API with
service-account credentials stored securely on the server.

Never put Google service-account credentials, private keys, or
privileged API keys in frontend code.

### 7.2 Import workflow

-   Admin configures the sheet URL or sheet ID and tab.
-   Admin can click "Sync Now".
-   Optionally run scheduled synchronization using a Vercel Cron Job or
    another secure scheduler.
-   Fetch rows server-side.
-   Validate and normalize each row.
-   Map sheet columns to CRM fields.
-   Match existing records using `external_id` first, then a carefully
    defined fallback such as normalized phone plus source.
-   Insert new leads.
-   Update permitted fields on existing leads.
-   Do not overwrite CRM-managed fields such as status, assigned
    employee, follow-up messages, or notes during routine sync unless
    explicitly configured.
-   Track rows skipped due to validation issues.
-   Store sync result, timestamp, inserted count, updated count, skipped
    count, and error details.
-   Make sync idempotent: running the same import twice must not create
    duplicate leads.

### 7.3 Column mapping

Create an admin configuration screen to map Google Sheet columns to: -
Name - Phone - Email - Company - Source - Campaign - Platform -
Message - External ID

Allow optional columns. Show a preview of sample rows before the first
import.

### 7.4 Sync safety

-   Validate the URL and allow only expected Google Sheets
    published/export URLs.
-   Add request timeout and sensible row limits.
-   Handle missing columns, blank rows, malformed phone numbers, and
    duplicate records.
-   Log sync failures without exposing secrets.
-   Do not automatically delete CRM leads when a row disappears from the
    sheet.
-   Keep a sync audit history.
-   Protect sync endpoints with admin authentication and a server-side
    secret for scheduled jobs.

------------------------------------------------------------------------

## 8. Calendar & Follow-up Management

Calendar is a core part of the product.

### 8.1 Calendar views

Provide: - Month view - Week view - Day view - Agenda/list view

Admin calendar: - Display follow-ups for all employees. - Filter by
employee, status, source, and follow-up type. - Use distinct visual
labels for due, completed, overdue, and cancelled follow-ups. - Clicking
an event opens the associated lead details. - Admin can create, edit,
reschedule, and cancel follow-ups.

Employee calendar: - Display only follow-ups linked to the employee's
assigned leads and owned follow-up records. - Employee can create, edit,
reschedule, and complete permitted follow-ups. - Do not expose other
employees' calendar events.

### 8.2 Follow-up fields

Suggested follow-up model:

  Field          Type        Notes
  -------------- ----------- -------------------------------
  id             UUID        Primary key
  lead_id        UUID        Related lead
  assigned_to    UUID        Employee responsible
  created_by     UUID        User who created it
  title          Text        e.g. "Call lead"
  message        Text        Follow-up note/message
  follow_up_at   Timestamp   Scheduled date and time
  status         Enum/Text   Pending, Completed, Cancelled
  completed_at   Timestamp   Completion time
  created_at     Timestamp   Creation time
  updated_at     Timestamp   Last update

Follow-up types can include Call, WhatsApp, Email, Meeting, and Other.

### 8.3 Upcoming follow-ups

Create a dedicated section with: - Due today - Due tomorrow - Next 7
days - Overdue - Completed recently

Each item should show: - Lead name - Phone - Follow-up date and time -
Employee - Follow-up message - Current lead status - Quick action to
open the lead

Overdue items should be visually noticeable but not alarmist.

### 8.4 Follow-up creation and editing

A user with permission can: - Select a date and time. - Choose follow-up
type. - Add a message or note. - Save the follow-up. - Edit or
reschedule it. - Mark it completed. - Cancel it with a reason if needed.

When a follow-up is created or changed: - Update the lead's
`next_follow_up_at` to the next pending follow-up, if the product uses
this denormalized field. - Recalculate it when a follow-up is completed
or cancelled. - Write an activity log entry. - Preserve prior follow-up
records instead of silently overwriting history.

Use the application's configured timezone consistently. Store timestamps
in UTC and display them in the configured business timezone.

------------------------------------------------------------------------

## 9. Follow-up Messages & Notes

The application should support follow-up message records, not just one
editable text field on the lead.

For each lead, show a chronological conversation/activity-style
timeline: - Date and time - Employee name - Follow-up type -
Message/note - Outcome (if captured) - Next follow-up date

Employees can create and update permitted follow-up messages for their
assigned leads. Admin can review and edit them. Prefer soft deletion or
an audit trail for edits/deletions so important history is not silently
lost.

Clarify in the UI whether a message is: - An internal CRM note, or - A
message actually sent to the lead.

Do not imply that WhatsApp, SMS, or email was sent unless an actual
messaging integration is implemented and confirms delivery. In the first
version, messages may simply be CRM notes unless a sending provider is
added.

------------------------------------------------------------------------

## 10. Reports & Analytics

### 10.1 Admin reports

Admin can see: - Total leads received - Leads assigned - Leads not
assigned - Leads by status - Leads by source/platform/campaign - Leads
created by date - Leads contacted - Follow-ups scheduled - Follow-ups
completed - Overdue follow-ups - Won leads - Lost leads - Conversion
rate - Employee-wise lead volume - Employee-wise follow-up completion -
Employee-wise won/lost leads - Average time to first contact, if data is
available - Lead ageing and pending lead counts

Filters: - Date range - Employee - Lead source - Campaign - Status

### 10.2 Employee reports

Each employee sees only: - Their assigned lead count - Their leads by
status - Their follow-ups due/completed/overdue - Their won and lost
leads - Their conversion rate - Their performance over time

Never expose another employee's individual metrics to an employee
account.

### 10.3 Metric definitions

Document formulas in the UI or report documentation: - **Conversion
Rate:** Won leads ÷ eligible leads × 100. Define the eligible lead
cohort consistently (prefer leads created or assigned within the
selected period). - **Follow-up Completion Rate:** Completed follow-ups
÷ (completed + due follow-ups) × 100, with cancelled follow-ups
excluded. - **Overdue Follow-ups:** Pending follow-ups whose scheduled
time is earlier than the current time. - **Lead Age:** Current date/time
minus lead creation time, unless the report explicitly measures time
since assignment.

Use clear labels so users understand what each metric means. Avoid
misleading comparisons across different date cohorts.

------------------------------------------------------------------------

## 11. Employee Activity Logs

Create an admin-only global activity section that records important
actions performed by every employee and admin.

Activity examples: - Logged in / logged out (if tracked) - Opened or
updated a lead (record only meaningful actions; avoid invasive click
tracking) - Changed lead status - Added a follow-up - Edited a follow-up
message - Rescheduled a follow-up - Completed a follow-up - Added a
note - Updated lead details - Lead assigned or reassigned - Lead marked
Won or Lost - Follow-up cancelled

Activity log fields: - id - actor_user_id - action_type - entity_type -
entity_id - lead_id (nullable) - summary - old_values (JSONB, where
appropriate) - new_values (JSONB, where appropriate) - created_at -
request metadata only where operationally necessary

Admin activity screen: - Employee name - Action - Lead reference - Date
and time - Summary - Filters by employee, action type, lead, and date
range

Employee activity screen: - Show only that employee's own activity.

Activity logs should be append-only for normal users. Do not allow
employees to edit or delete audit records. Avoid storing passwords,
tokens, full payment data, or unnecessary sensitive personal information
in logs.

------------------------------------------------------------------------

## 12. Database Design --- Supabase

Use PostgreSQL with UUID primary keys and proper foreign keys.

Recommended tables:

### `profiles`

-   `id` UUID primary key referencing `auth.users.id`
-   `full_name`
-   `email`
-   `role` (`admin` or `employee`)
-   `is_active`
-   `created_at`
-   `updated_at`

### `leads`

-   Fields defined in Section 6
-   Foreign key `assigned_to` references `profiles.id`
-   Unique constraint on `external_id` where applicable
-   Indexes on `assigned_to`, `status`, `created_at`,
    `next_follow_up_at`, `phone`

### `follow_ups`

-   Fields defined in Section 8
-   Foreign keys to `leads`, `profiles`
-   Indexes on `lead_id`, `assigned_to`, `follow_up_at`, `status`

### `lead_notes` (optional if notes are separate from follow-ups)

-   `id`
-   `lead_id`
-   `created_by`
-   `body`
-   `note_type`
-   `created_at`
-   `updated_at`
-   `deleted_at` (optional soft delete)

### `lead_status_history`

-   `id`
-   `lead_id`
-   `changed_by`
-   `old_status`
-   `new_status`
-   `created_at`

### `activity_logs`

-   Fields defined in Section 11

### `google_sheet_integrations`

-   `id`
-   `name`
-   `spreadsheet_id` or published URL reference
-   `sheet_tab`
-   `column_mapping` JSONB
-   `is_active`
-   `last_synced_at`
-   `created_by`
-   `created_at`
-   `updated_at`

### `sync_logs`

-   `id`
-   `integration_id`
-   `started_at`
-   `completed_at`
-   `status`
-   `inserted_count`
-   `updated_count`
-   `skipped_count`
-   `error_summary`
-   `created_by`

### `app_settings` (optional)

-   Business timezone
-   Default lead statuses
-   Follow-up defaults
-   UI preferences

Create SQL migrations for all tables, constraints, indexes, enums/check
constraints, and triggers where appropriate.

------------------------------------------------------------------------

## 13. Supabase Row Level Security (RLS)

RLS is mandatory.

### Profiles

-   Authenticated users can read their own profile.
-   Admins can read/manage employee profiles according to policy.
-   Users cannot promote themselves to admin.
-   Role changes must be performed through a trusted server-side admin
    operation.

### Leads

-   Admin can read and manage all leads.
-   Employee can select only rows where `assigned_to = auth.uid()`.
-   Employee can update only permitted fields on assigned leads.
-   Employee cannot change `assigned_to`, delete a lead, or alter
    privileged fields.
-   Ensure updates cannot be used to change a lead's owner and then read
    it.

### Follow-ups

-   Admin can read/manage all follow-ups.
-   Employee can access follow-ups only when they are responsible for
    the follow-up and the linked lead is assigned to them.
-   Validate both the follow-up ownership and linked lead ownership.
-   Employees cannot attach a follow-up to an unassigned lead.

### Activity logs

-   Admin can read all logs.
-   Employee can read only their own logs.
-   Inserts should be made through trusted server-side logic or tightly
    scoped policies.
-   Normal users cannot update or delete logs.

### Integration and sync tables

-   Admin-only access.
-   Never expose service-role keys to the browser.

Test RLS using separate admin and employee accounts, including attempts
to access another employee's lead through direct API calls.

------------------------------------------------------------------------

## 14. UI/UX Design Direction

### Visual inspiration

Use Manychat as a visual reference for: - Clean, friendly dashboard
layouts. - Rounded cards and controls. - Clear typography hierarchy. -
Modern sidebar navigation. - Soft background colors. - Strong but
restrained accent colors. - Helpful empty states. - Smooth transitions
and micro-interactions.

Do not copy Manychat's logo, proprietary illustrations, exact layouts,
or brand assets. Create an original CRM identity.

### Suggested design system

-   Background: very light neutral/soft grey.
-   Surface: white cards.
-   Primary: modern blue or violet accent.
-   Success: green.
-   Warning: amber.
-   Danger: red.
-   Text: dark charcoal.
-   Muted text: cool grey.
-   Borders: subtle neutral grey.
-   Radius: rounded-lg / rounded-xl.
-   Shadows: light and restrained.

Use a consistent spacing scale and reusable components.

### Core UI components

-   Collapsible sidebar
-   Top navigation bar
-   User profile menu
-   Dashboard metric cards
-   Searchable/filterable data table
-   Lead detail drawer
-   Status badges
-   Follow-up timeline
-   Calendar event cards
-   Date-range picker
-   Employee selector
-   Confirmation dialogs
-   Toast notifications
-   Skeleton loaders
-   Empty states
-   Error states
-   Responsive mobile navigation

### Animation requirements

Use Framer Motion for: - Sidebar and drawer transitions. - Modal and
dropdown entrances. - Card hover states. - Page transitions where
appropriate. - Calendar event interactions. - Status update feedback. -
Success animation when a lead is marked Won. - Confetti animation on
successful lead closure.

Keep animations short and purposeful. Support `prefers-reduced-motion`.
Do not animate every element continuously.

### Lead closure celebration

After the server confirms the status update to Won: 1. Show a success
toast. 2. Display a brief celebration overlay or confetti. 3. Show the
message: **"Congratulations! You closed this lead."** 4. Show the lead
name. 5. Provide a button to return to the lead list.

Do not show a success state before the database update succeeds.

------------------------------------------------------------------------

## 15. Suggested Application Routes

Use Next.js App Router and protect routes by role.

### Public

-   `/login`
-   `/forgot-password`
-   `/reset-password`

### Admin

-   `/admin`
-   `/admin/leads`
-   `/admin/leads/[id]`
-   `/admin/calendar`
-   `/admin/follow-ups`
-   `/admin/employees`
-   `/admin/employees/[id]`
-   `/admin/reports`
-   `/admin/activity`
-   `/admin/integrations/google-sheets`
-   `/admin/settings`

### Employee

-   `/employee`
-   `/employee/leads`
-   `/employee/leads/[id]`
-   `/employee/calendar`
-   `/employee/follow-ups`
-   `/employee/reports`
-   `/employee/activity`
-   `/employee/profile`

Redirect users to the correct dashboard after login. Unauthorized routes
should return an appropriate forbidden/not-found experience without
leaking data.

------------------------------------------------------------------------

## 16. API / Server Actions

Implement secure server-side operations for:

-   Authentication and session validation
-   Fetch dashboard metrics
-   List and search leads
-   Create lead
-   Update lead
-   Assign/reassign lead (admin only)
-   Delete/archive lead (admin only)
-   Change lead status
-   Add/edit follow-up
-   Complete/cancel follow-up
-   Fetch calendar events
-   Fetch reports
-   Fetch activity logs
-   Manage employees
-   Configure Google Sheet integration
-   Run Google Sheet sync
-   Fetch sync history

Every server operation must: - Validate input with Zod or an equivalent
schema validator. - Check authenticated user and role. - Enforce lead
ownership. - Return safe, typed responses. - Handle errors without
exposing secrets or database internals. - Write appropriate activity and
history records. - Use transactions where multiple related writes must
succeed together.

Do not trust role, employee ID, lead ID, or permissions sent by the
browser without verifying them server-side.

------------------------------------------------------------------------

## 17. Security & Privacy

-   Use Supabase Auth with secure session handling.
-   Use RLS on every user-facing table.
-   Keep Supabase service-role key and Google credentials server-only.
-   Validate all form inputs on client and server.
-   Add rate limiting to login-sensitive and sync endpoints.
-   Protect admin actions with role checks.
-   Use soft delete or archival for leads where auditability is
    important.
-   Avoid exposing lead data in public routes or metadata.
-   Do not log secrets or unnecessary personal data.
-   Use HTTPS in production.
-   Add secure headers and appropriate CORS configuration.
-   Protect scheduled sync endpoints with a secret.
-   Back up the database and document restore procedures.
-   Add audit history for assignment, status, and follow-up changes.
-   Consider applicable privacy and data-retention requirements for the
    business's operating regions.

------------------------------------------------------------------------

## 18. Performance & Reliability

-   Use server-side pagination for large lead lists.
-   Add database indexes for common filters and sorting.
-   Avoid fetching every lead just to calculate dashboard metrics.
-   Use aggregate queries or database views for reports.
-   Debounce search inputs.
-   Cache only non-sensitive data where appropriate.
-   Revalidate data after mutations.
-   Use optimistic UI only when rollback is reliable.
-   Add loading, empty, and error states to every major screen.
-   Handle Google Sheets API rate limits and temporary failures.
-   Make imports idempotent and retry-safe.

------------------------------------------------------------------------

## 19. Testing Requirements

### Authentication

-   Admin login and redirect.
-   Employee login and redirect.
-   Disabled employee cannot access the app.
-   Password reset flow.

### Authorization

-   Employee cannot view another employee's lead.
-   Employee cannot access unassigned leads.
-   Employee cannot assign or delete leads.
-   Employee cannot access admin reports or activity logs.
-   Employee cannot change their own role.
-   Direct API/RLS attempts are blocked.

### Leads

-   Import new leads.
-   Update existing lead without duplicate creation.
-   Assign and reassign leads.
-   Change lead status.
-   Close a lead as Won and trigger celebration only after success.
-   Archive/delete lead as admin.
-   Preserve status history.

### Follow-ups

-   Create follow-up.
-   Edit and reschedule follow-up.
-   Complete and cancel follow-up.
-   Overdue calculation.
-   Calendar filtering by employee.
-   Employee cannot modify another employee's follow-up.

### Reports

-   Metrics match underlying records.
-   Date filters work.
-   Employee reports are scoped to the current employee.
-   Admin reports show all authorized records.

### Activity

-   Each important action creates a log.
-   Employee sees only their own activity.
-   Admin can filter all activity.
-   Activity records cannot be edited by employees.

### Responsive design

-   Desktop, tablet, and mobile layouts.
-   Keyboard navigation.
-   Accessible focus states.
-   Reduced-motion support.

------------------------------------------------------------------------

## 20. Development Phases

### Phase 1 --- Foundation

-   Initialize Next.js, TypeScript, Tailwind, and component library.
-   Configure Supabase.
-   Create migrations and database schema.
-   Implement authentication and role-based routing.
-   Implement RLS policies.
-   Create the shared dashboard shell and responsive navigation.

### Phase 2 --- Lead Management

-   Build admin lead list and detail view.
-   Build employee lead list and detail view.
-   Implement lead creation, editing, assignment, and status changes.
-   Add status history and activity logging.

### Phase 3 --- Google Sheets Integration

-   Configure sheet source and column mapping.
-   Build preview and manual sync.
-   Add duplicate detection and safe upsert logic.
-   Add sync logs and error reporting.
-   Add scheduled sync only after manual sync is stable.

### Phase 4 --- Calendar & Follow-ups

-   Build calendar views.
-   Build follow-up creation and editing.
-   Add upcoming and overdue sections.
-   Add employee-specific calendar restrictions.
-   Add lead follow-up timeline.

### Phase 5 --- Reports & Activity

-   Build admin reports.
-   Build employee reports.
-   Build global admin activity feed.
-   Build employee activity view.
-   Validate report formulas.

### Phase 6 --- Polish & Launch

-   Add animations and lead closure celebration.
-   Add responsive refinements.
-   Add accessibility improvements.
-   Run security and RLS tests.
-   Add error monitoring and backups.
-   Deploy to Vercel and configure production Supabase.

------------------------------------------------------------------------

## 21. Acceptance Criteria

The project is ready for launch only when:

1.  Admin and employee logins work independently.
2.  Admin can view, create, edit, assign, reassign, and archive/delete
    leads.
3.  Employees can see only their assigned leads, including through
    direct API access.
4.  Employees can update permitted lead statuses and follow-ups.
5.  Google Sheet sync imports leads without creating duplicates.
6.  CRM-managed fields are not accidentally overwritten by sheet sync.
7.  Admin and employee calendars show only their authorized events.
8.  Upcoming and overdue follow-ups are correctly calculated.
9.  Admin reports show global authorized data; employee reports show
    only personal data.
10. Activity logs record important actions with actor and timestamp.
11. A Won status transition triggers the congratulations animation after
    a successful save.
12. UI works on desktop, tablet, and mobile.
13. Supabase RLS policies and role checks pass security tests.
14. No privileged keys or credentials are exposed in client bundles.

------------------------------------------------------------------------

## 22. Important Product Decisions / Assumptions

Use these defaults unless the business owner changes them:

-   One admin role and one employee role for the first release.
-   One Google Sheet integration initially, but design the database to
    support more later.
-   Google Sheet is an incoming lead source; Supabase is the operational
    source of truth after import.
-   Routine sync must not overwrite employee assignments, statuses,
    follow-ups, or notes.
-   Employees can edit only leads assigned to them.
-   Admin can see and manage all leads.
-   Employees can view only their own reports and activity.
-   Follow-up messages are internal CRM notes in the first version
    unless an actual WhatsApp/email integration is added.
-   Lead deletion should preferably be soft deletion/archive to preserve
    auditability.
-   Use a configurable business timezone.
-   Do not build WhatsApp sending, call recording, telephony, or
    automated messaging unless separately requested.

------------------------------------------------------------------------

## 23. Final Instructions for the AI Development Agent

Build this as a complete, working application --- not just a static UI
prototype.

Before coding: 1. Inspect the project structure and existing files. 2.
Create a concise implementation plan. 3. Confirm the database schema and
permission model. 4. Set up environment variable examples in
`.env.example`. 5. Never hardcode credentials.

During development: - Use reusable components and clean folder
structure. - Use TypeScript throughout. - Use server-side authorization
and Supabase RLS. - Keep admin and employee experiences separate. -
Implement real database-backed functionality for every visible action. -
Do not use mock data in production flows. Seed clearly labeled demo data
only for local development. - Add comments for complex permission and
synchronization logic. - Ensure all forms have validation and useful
error messages. - Ensure every button works; do not leave decorative
controls that appear functional.

Suggested folder structure:

``` text
src/
  app/
    (auth)/
      login/
      forgot-password/
    admin/
      page.tsx
      leads/
      calendar/
      follow-ups/
      employees/
      reports/
      activity/
      integrations/
      settings/
    employee/
      page.tsx
      leads/
      calendar/
      follow-ups/
      reports/
      activity/
      profile/
    api/
  components/
    layout/
    dashboard/
    leads/
    calendar/
    follow-ups/
    reports/
    activity/
    ui/
  lib/
    supabase/
    auth/
    permissions/
    validations/
    google-sheets/
    reports/
    utils/
  hooks/
  types/
  styles/
supabase/
  migrations/
  seed.sql
```

Deliverables: - Fully functional Next.js application. - Supabase SQL
migrations and RLS policies. - `.env.example` with variable names and
descriptions only. - Google Sheets integration setup instructions. -
README with local setup, deployment, admin creation, and sync
configuration. - Basic automated tests for critical authorization and
lead workflows.

**Priority order:** security and data isolation first, correct
lead/follow-up workflows second, Google Sheets sync third, reports and
activity fourth, and visual polish/animations fifth.
