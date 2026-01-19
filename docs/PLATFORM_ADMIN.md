# Platform Admin & System Super User Guide

## Overview

This document provides comprehensive documentation for the Platform Admin system and System Super User role. This is a **global, platform-level control plane** that exists completely separate from tenant-scoped functionality. It is intended only for the system owner/platform operator, not tenant admins or end users.

## Table of Contents

1. [System Super User Role](#system-super-user-role)
2. [Architecture & Design](#architecture--design)
3. [Authentication & Authorization](#authentication--authorization)
4. [Platform Admin Routes](#platform-admin-routes)
5. [Tenant Management](#tenant-management)
6. [Tenant Approval Workflow](#tenant-approval-workflow)
7. [SaaS-Level Metadata](#saas-level-metadata)
8. [Audit Logging](#audit-logging)
9. [Data & Code Boundaries](#data--code-boundaries)
10. [Setup & Configuration](#setup--configuration)
11. [Best Practices](#best-practices)

---

## System Super User Role

### Concept

The **System Super User** is a platform-level role that:

- **Bypasses tenant scoping intentionally** - Can access data across all tenants
- **Has visibility across all tenants** - Can view and manage any tenant
- **Never assignable by tenant admins** - Only system-level administrators can create system super users
- **Strictly for platform governance** - Not for tenant operations

### Key Characteristics

1. **Global Scope**: System super users operate outside tenant boundaries
2. **Platform Operations Only**: Used for tenant management, platform governance, and SaaS-level operations
3. **Separate from Tenant Roles**: Completely independent from tenant admin, finance_manager, treasurer, or member roles
4. **Secure by Default**: All platform admin routes are protected and inaccessible to non-super users

### User Interface

System super users have access to:
- `/platform/products` - Product management (create, edit, view products)
- `/platform/products/[id]` - Product details and settings
- `/platform/products/[id]/validation` - Product-specific validation dashboard
- `/platform/admin-users` - Platform administrator management
- `/platform/admin-users/new` - Create new platform administrators
- `/platform/audit` - Platform-level audit logs
- `/platform/settings` - Platform settings and account management

Regular tenant users cannot access these routes.

### Header and Navigation

- **Header Logo**: The platform admin header logo links to the homepage (`/`) for easy navigation
- **User Badge**: The header includes a user badge dropdown with:
  - User profile information (name, email)
  - Dashboard link (platform dashboard for platform admins)
  - Profile link (platform profile page)
  - Logout option

---

## Architecture & Design

### Separation of Concerns

The platform admin system maintains strict separation:

```
┌─────────────────────────────────────┐
│   Platform Admin (System Level)    │
│   - System Super Users              │
│   - Tenant Management               │
│   - Platform Audit Logs             │
│   - SaaS Metadata                   │
└─────────────────────────────────────┘
              │
              │ (separate)
              │
┌─────────────────────────────────────┐
│   Tenant-Scoped Operations          │
│   - Tenant Admins                    │
│   - Finance Managers                 │
│   - Regular Users                    │
│   - Tenant Audit Logs                │
└─────────────────────────────────────┘
```

### Database Schema

#### Users Table
- `is_system_super_user` (BOOLEAN) - Flag indicating system super user status
- `avatar_url` (TEXT) - Profile picture URL for platform administrators (stored in users table since they don't have member records)
- `two_factor_secret` (TEXT) - Base32-encoded TOTP secret for 2FA
- `two_factor_enabled` (BOOLEAN) - Whether 2FA is enabled for this user
- `two_factor_verified` (BOOLEAN) - Whether 2FA setup has been verified
- `two_factor_backup_codes` (TEXT) - JSON array of backup codes for account recovery

#### Tenants Table
- `approval_status` (VARCHAR) - 'pending', 'approved', 'rejected'
- `approved_by` (INTEGER) - System user who approved
- `approved_at` (TIMESTAMP) - Approval timestamp
- `rejection_reason` (TEXT) - Optional rejection reason
- `organization_type` (VARCHAR) - Type of organization
- `plan_type` (VARCHAR) - 'free', 'trial', 'paid' (nullable)
- `subscription_status` (VARCHAR) - Subscription status (nullable)
- `trial_ends_at` (TIMESTAMP) - Trial end date (nullable)
- `require_2fa` (BOOLEAN) - Whether this tenant requires 2FA for all users
- `deleted_at` (TIMESTAMP) - Soft delete timestamp

#### Platform Audit Logs Table
- Separate from tenant `audit_logs` table
- Tracks all platform-level actions
- Includes system user, action, target, and change tracking

---

## Authentication & Authorization

### System Super User Authentication

System super users authenticate the same way as regular users, but the system checks the `is_system_super_user` flag:

```typescript
// lib/auth.ts
export async function getCurrentUser(): Promise<User | null> {
  // ... session validation ...
  
  const isSystemSuperUser = userData.is_system_super_user === true
  
  // System super users bypass tenant requirement
  if (!isSystemSuperUser) {
    // Regular user - requires tenant_id
    if (!tenantId) {
      return null
    }
  }
  
  return {
    // ... user data ...
    is_system_super_user: isSystemSuperUser,
  }
}
```

### Authorization Checks

All platform admin routes use `requireSystemSuperUser()`:

```typescript
// app/platform/layout.tsx
export default async function PlatformLayout({ children }) {
  try {
    const systemUser = await requireSystemSuperUser()
    // ... render platform admin UI ...
  } catch (error) {
    redirect("/dashboard") // Not a system super user
  }
}
```

### Session Management

System super users can have sessions without a `tenant_id` (or with a placeholder tenant_id). The `createSession()` function handles this:

```typescript
// System super users don't require tenant_id
if (isSystemSuperUser) {
  tenantId = userCheck[0].tenant_id || null // Optional
} else {
  tenantId = await getTenantForUser(userId) // Required
  if (!tenantId) {
    throw new Error("User must be assigned to a tenant")
  }
}
```

---

## Platform Admin Routes

### Route Protection

All platform admin routes are under `/platform/*` and are protected by:

1. **Authentication**: User must be logged in
2. **System Super User Check**: User must have `is_system_super_user = true`
3. **Layout-Level Protection**: The `/platform/layout.tsx` enforces authorization

### Available Routes

#### `/platform/tenants`
- **Purpose**: List all registered tenants
- **Features**:
  - View all tenants with status badges
  - Filter by approval status
  - View tenant statistics (user counts, creation dates)
  - Navigate to tenant detail pages

#### `/platform/tenants/[id]`
- **Purpose**: Individual tenant management
- **Features**:
  - View tenant details
  - Manage tenant lifecycle (activate/deactivate)
  - Approve/reject tenants
  - Update SaaS metadata
  - View admin users
  - Soft delete tenants

#### `/platform/admin-users`
- **Purpose**: Manage platform administrators
- **Features**:
  - View all system super users
  - Create new platform administrators
  - View platform admin details
  - Filter and search capabilities

#### `/platform/admin-users/new`
- **Purpose**: Create new platform administrators
- **Features**:
  - Secure form for creating system super users
  - Email, full name, and password fields
  - Automatic audit logging

#### `/platform/audit`
- **Purpose**: Platform-level audit logs
- **Features**:
  - View all platform admin actions
  - Filter by action type
  - View change history (old/new values)
  - Track system user who performed action

#### `/platform/validation`
- **Purpose**: Customer validation and interview management
- **Features**:
  - Validation dashboard with statistics (interviews, submissions, high commitment, early launch)
  - One-on-one interview management (create, edit, view details)
  - Online form submission review and management
  - Follow-up action tracking and management
  - Validation insights and pattern analysis
  - Early launch list for interested churches
  - Shareable link generation for online validation form
  - Numbered table views for easy data scanning

#### `/platform/settings`
- **Purpose**: Platform-wide settings and configuration
- **Features**:
  - Platform theme configuration (affects frontend pages and dashboard defaults)
  - Platform logo upload (displayed in header instead of default logo, links to homepage)
  - Platform default currency
  - Account information display with profile picture
  - Password change
  - Recent platform activities
  - Link to profile management page

#### `/platform/settings/profile`
- **Purpose**: Profile management for platform administrators
- **Features**:
  - Edit full name
  - Upload and manage profile picture (stored in `users.avatar_url`)
  - View account information
  - Profile picture displayed in header and settings page

---

## Tenant Management

### Tenant Lifecycle

Tenants go through the following states:

```
Registration → Pending → Approved → Active
                      ↓
                   Rejected
                      ↓
                   (Can be re-approved)
```

### Lifecycle States

1. **Pending**: New tenant registration awaiting approval
2. **Approved**: Tenant approved by system super user
3. **Rejected**: Tenant registration rejected (with optional reason)
4. **Active**: Tenant is active and users can access
5. **Inactive**: Tenant is deactivated (users cannot access)
6. **Deleted**: Tenant is soft-deleted (deleted_at is set)

### Tenant Actions

#### Approve Tenant
- Sets `approval_status = 'approved'`
- Sets `is_active = true`
- Records `approved_by` and `approved_at`
- Clears `rejection_reason`
- Logs to platform audit logs

#### Reject Tenant
- Sets `approval_status = 'rejected'`
- Sets `is_active = false`
- Optionally records `rejection_reason`
- Logs to platform audit logs

#### Activate Tenant
- Sets `is_active = true`
- Allows tenant users to access the system
- Logs to platform audit logs

#### Deactivate Tenant
- Sets `is_active = false`
- Prevents all tenant users from accessing the system
- Shows "tenant disabled" message on login
- Logs to platform audit logs

#### Delete Tenant (Soft Delete)
- Sets `deleted_at = NOW()`
- Sets `is_active = false`
- Hides tenant from normal listings
- Can be reversed by system administrator
- Logs to platform audit logs

### Tenant Information

Each tenant displays:
- **Basic Info**: Name, organization type, subdomain
- **Status**: Approval status, active status
- **Statistics**: User count, active user count
- **Admin Users**: List of tenant admin users
- **Timestamps**: Created, updated, approved dates
- **SaaS Metadata**: Plan type, subscription status, trial info

---

## Tenant Approval Workflow

### Registration Flow

1. **Tenant Registration**:
   ```typescript
   // app/actions/auth.ts - createTenant()
   INSERT INTO tenants (name, is_active, approval_status)
   VALUES (${churchName}, false, 'pending')
   ```

2. **Admin User Creation**:
   - Admin user is created for the tenant
   - User is initially inactive until email verification
   - After email verification, user is active but tenant is still pending

3. **System Super User Approval**:
   - System super user reviews tenant in `/platform/tenants`
   - Can approve or reject with optional reason
   - Upon approval, tenant becomes active

### Approval States

#### Pending
- Tenant is registered but not approved
- Users cannot access the system
- Login shows: "Your organization registration is pending approval"

#### Approved
- Tenant is approved by system super user
- Tenant is active
- Users can access the system normally

#### Rejected
- Tenant registration was rejected
- Users cannot access the system
- Login shows: "Your organization registration was rejected"
- Can be re-approved by system super user

### Login Flow Integration

The login action checks tenant status:

```typescript
// app/actions/auth.ts - login()
if (tenant.approval_status === 'pending') {
  return { 
    error: "Your organization registration is pending approval...",
    code: "TENANT_PENDING_APPROVAL" 
  }
}

if (tenant.approval_status === 'rejected') {
  return { 
    error: "Your organization registration was rejected...",
    code: "TENANT_REJECTED" 
  }
}

if (!tenant.is_active) {
  return { 
    error: "Your organization account has been disabled...",
    code: "TENANT_DISABLED" 
  }
}
```

---

## SaaS-Level Metadata

### Purpose

SaaS metadata fields prepare the system for future subscription and billing integration. These fields are:

- **Not enforced yet** - No billing logic is implemented
- **Editable only by System Super User** - Hidden from tenant admins
- **Nullable** - All fields are optional until subscriptions are implemented

### Fields

#### `plan_type`
- Values: `'free'`, `'trial'`, `'paid'`, or `NULL`
- Purpose: Indicates the subscription plan type
- Future Use: Will determine feature access and billing tier

#### `subscription_status`
- Values: `'active'`, `'trialing'`, `'past_due'`, `'cancelled'`, or `NULL`
- Purpose: Current subscription status
- Future Use: Will control access and billing state

#### `trial_ends_at`
- Type: `TIMESTAMP` or `NULL`
- Purpose: End date for trial period
- Future Use: Will automatically transition from trial to paid or free

#### `organization_type`
- Type: `VARCHAR(100)` or `NULL`
- Purpose: Type of organization (Church, NGO, Non-profit, etc.)
- Use: For categorization and reporting

### Management

System super users can update SaaS metadata via the tenant detail page:

```typescript
// app/actions/platform.ts - updateTenantMetadata()
await updateTenantMetadata(tenantId, {
  plan_type: 'trial',
  subscription_status: 'trialing',
  trial_ends_at: new Date('2024-12-31'),
  organization_type: 'Church'
})
```

All changes are logged to platform audit logs.

---

## Audit Logging

### Platform Audit Logs

Platform audit logs are **separate** from tenant audit logs and track all system-level actions.

#### Table: `platform_audit_logs`

```sql
CREATE TABLE platform_audit_logs (
  id SERIAL PRIMARY KEY,
  system_user_id INTEGER NOT NULL REFERENCES users(id),
  action VARCHAR(255) NOT NULL,
  target_type VARCHAR(100) NOT NULL, -- 'tenant', 'user', etc.
  target_id INTEGER,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Logged Actions

All platform admin actions are logged:

- `TENANT_APPROVED` - Tenant was approved
- `TENANT_REJECTED` - Tenant was rejected
- `TENANT_ACTIVATED` - Tenant was activated
- `TENANT_DEACTIVATED` - Tenant was deactivated
- `TENANT_DELETED` - Tenant was soft-deleted
- `TENANT_METADATA_UPDATED` - SaaS metadata was updated

#### Audit Log Contents

Each log entry includes:
- **System User**: Who performed the action
- **Action**: What action was performed
- **Target**: What entity was affected (tenant, user, etc.)
- **Old Values**: Previous state (JSON)
- **New Values**: New state (JSON)
- **Request Metadata**: IP address, user agent
- **Timestamp**: When the action occurred

#### Accessing Audit Logs

Platform audit logs are accessible at `/platform/audit` and show:
- All platform admin actions
- Change history with before/after values
- System user who performed each action
- Timestamps and request metadata

---

## Platform Settings & Configuration

### Platform-Level Settings

Platform settings are stored separately from tenant settings using `tenant_id = NULL` in the `system_settings` table. This ensures:

- **Platform theme** affects frontend pages (login, landing, etc.) and dashboard defaults
- **Tenant themes** only affect their specific dashboard (not frontend pages)
- **Platform logo** is used as the default logo for frontend pages
- **Platform currency** is the default currency for new tenants

### Theme System Architecture

The theme system maintains strict separation:

1. **Platform Theme** (`system_settings` with `tenant_id = NULL`):
   - Applied to frontend pages via `app/layout.tsx`
   - Used as default for dashboard if tenant has no theme
   - Managed by platform administrators only

2. **Tenant Theme** (`system_settings` with `tenant_id = <tenant_id>`):
   - Applied only to tenant's dashboard via `app/dashboard/layout.tsx`
   - Does NOT affect frontend pages (login, landing, etc.)
   - Managed by tenant administrators

### Platform Configuration Components

- `PlatformThemeSelector` - Platform theme selection
- `PlatformLogoUpload` - Platform logo management (displayed in header)
- `PlatformCurrencySelector` - Platform default currency
- `ProfileForm` - Profile editing (shared component, works for both tenant users and platform admins)
- `UserBadge` - User dropdown in header (displays profile picture if available)

### Filter System

The platform admin interface includes a reusable filter component (`components/platform/filters.tsx`) that provides:

- **Text search** - Search across tenant names, organization types, etc.
- **Select filters** - Filter by approval status, active status, plan type, etc.
- **Date filters** - Filter by creation date, approval date, etc.
- **URL integration** - Filters are stored in URL parameters for sharing/bookmarking
- **Active filter indicators** - Visual indicators for active filters
- **Clear filters** - Easy reset of all filters

Filters are currently implemented on:
- `/platform/tenants` - Filter by search, approval status, active status, plan type

---

## Data & Code Boundaries

### Strict Separation

The platform admin system maintains strict boundaries:

#### Platform-Level Logic
- **Location**: `/app/platform/*`, `/app/actions/platform.ts`
- **Authorization**: `requireSystemSuperUser()`
- **Queries**: Explicitly bypass tenant scoping
- **Audit Logs**: `platform_audit_logs` table

#### Tenant-Scoped Logic
- **Location**: `/app/dashboard/*`, `/app/actions/*` (except platform.ts)
- **Authorization**: Tenant role checks
- **Queries**: Always filter by `tenant_id`
- **Audit Logs**: `audit_logs` table (tenant-scoped)

### Query Patterns

#### Platform Admin Queries (No Tenant Filter)
```typescript
// app/actions/platform.ts
const tenants = await sql`
  SELECT * FROM tenants
  WHERE deleted_at IS NULL
  ORDER BY created_at DESC
`
```

#### Tenant-Scoped Queries (Always Filter by Tenant)
```typescript
// app/actions/income.ts
const tenantId = await requireTenantId()
const transactions = await sql`
  SELECT * FROM income_transactions
  WHERE tenant_id = ${tenantId}
`
```

### No Accidental Bypass

The system ensures no accidental bypass of tenant scoping:

1. **Platform routes are separate** - `/platform/*` vs `/dashboard/*`
2. **Different authorization functions** - `requireSystemSuperUser()` vs `requireTenantId()`
3. **Different audit log tables** - `platform_audit_logs` vs `audit_logs`
4. **Explicit queries** - Platform queries intentionally omit tenant filters

---

## Two-Factor Authentication

### Overview

Two-factor authentication (2FA) is a security feature that requires users to provide a second form of authentication in addition to their password. The system uses TOTP (Time-based One-Time Password) which is compatible with authenticator apps like Google Authenticator, Authy, Microsoft Authenticator, and others.

### 2FA Requirements

**2FA for All Users:**
- 2FA is optional for all users (including platform and tenant administrators)
- Users can enable or disable 2FA via a toggle in their settings
- Platform administrators can require 2FA for all users in a tenant via the tenant's `require_2fa` setting
- When tenant requirement is enabled, all users in that tenant must set up 2FA
- Users receive email and in-app notifications when 2FA is enabled or disabled for security awareness

### 2FA Setup Flow

1. **User initiates setup** in their settings page (`/dashboard/settings` or `/platform/settings`)
2. **System generates**:
   - A TOTP secret (base32-encoded)
   - A QR code for easy scanning
   - 10 backup codes for account recovery
3. **User scans QR code** with their authenticator app
4. **User verifies setup** by entering a 6-digit code from their app
5. **2FA is enabled** and the user can now use it for login

### 2FA Login Flow

1. User enters email and password
2. If 2FA is enabled, user is redirected to `/verify-2fa`
3. User enters 6-digit code from authenticator app (or backup code)
4. Upon successful verification, user is logged in

### Tenant-Level 2FA Requirement

Platform administrators can require 2FA for all users in a tenant:

1. Navigate to `/platform/tenants/[id]`
2. Find the "Two-Factor Authentication" card
3. Toggle "Require 2FA for All Users"
4. All users in that tenant will be required to set up 2FA

**Note**: When a tenant's 2FA requirement is enabled:
- Existing users without 2FA will be prompted to set it up on their next login
- New users will be required to set up 2FA before they can fully use the system
- 2FA is optional for all users (including admins) - can be enabled/disabled via toggle
- Users receive email and in-app notifications when 2FA is enabled or disabled

### Backup Codes

Each user receives 10 backup codes when they set up 2FA. These codes can be used to log in if the user loses access to their authenticator app. Backup codes are:
- Single-use (removed after use)
- Stored securely in the database
- Can be downloaded or copied during setup

### Security Considerations

- **Secret Storage**: TOTP secrets are stored in the database (base32-encoded)
- **Backup Codes**: Backup codes are stored as a JSON array in the database
- **Verification Window**: TOTP verification allows a 2-time-step window (60 seconds) for clock drift tolerance
- **Rate Limiting**: Consider implementing rate limiting on 2FA verification attempts

### Database Schema

**Users Table:**
- `two_factor_secret` (TEXT) - Base32-encoded TOTP secret
- `two_factor_enabled` (BOOLEAN) - Whether 2FA is enabled
- `two_factor_verified` (BOOLEAN) - Whether setup has been verified
- `two_factor_backup_codes` (TEXT) - JSON array of backup codes

**Tenants Table:**
- `require_2fa` (BOOLEAN) - Whether tenant requires 2FA for all users

### Migration Scripts

Run the following migration scripts to add 2FA support:

```bash
# Add 2FA fields to users table
psql $DATABASE_URL < scripts/025_add_2fa_to_users.sql

# Add 2FA requirement to tenants table
psql $DATABASE_URL < scripts/026_add_2fa_requirement_to_tenants.sql
```

---

## Setup & Configuration

### Creating a System Super User

System super users must be created manually via SQL:

```sql
-- Option 1: Create new system super user
INSERT INTO users (email, password_hash, full_name, role, is_active, email_verified, is_system_super_user)
VALUES (
  'admin@platform.com',
  '$2a$10$...', -- bcrypt hash of password
  'Platform Administrator',
  'admin',
  true,
  true,
  true
);

-- Option 2: Promote existing user to system super user
UPDATE users
SET is_system_super_user = true
WHERE email = 'admin@platform.com';
```

**Important**: System super users should:
- Have strong passwords
- Use 2FA if available
- Be limited to platform operators only
- Never be assignable by tenant admins

### Running the Migration

Run the platform admin schema migration:

```bash
# Run the SQL migration
psql $DATABASE_URL < scripts/022_platform_admin_schema.sql
```

This creates:
- `is_system_super_user` column on users table
- Tenant approval and SaaS metadata fields
- `platform_audit_logs` table
- Indexes for performance

### Verifying Setup

After setup, verify:

```sql
-- Check system super users
SELECT id, email, full_name, is_system_super_user
FROM users
WHERE is_system_super_user = true;

-- Check tenant approval statuses
SELECT id, name, approval_status, is_active
FROM tenants
ORDER BY created_at DESC;

-- Check platform audit logs
SELECT COUNT(*) FROM platform_audit_logs;
```

---

## Best Practices

### Security

1. **Limit System Super Users**: Only create system super users for platform operators
2. **Strong Authentication**: Use strong passwords and consider 2FA
3. **Audit Everything**: All platform actions are logged
4. **Separate Routes**: Platform routes are completely separate from tenant routes

### Tenant Management

1. **Review Before Approval**: Review tenant registration details before approving
2. **Document Rejections**: Provide clear rejection reasons when rejecting tenants
3. **Monitor Activity**: Regularly review platform audit logs
4. **Soft Delete**: Use soft delete for tenants (can be reversed)

### SaaS Metadata

1. **Prepare for Future**: Populate SaaS metadata fields as subscriptions are implemented
2. **Document Changes**: All metadata changes are logged
3. **Keep Current**: Update subscription status as billing state changes

### Code Maintenance

1. **Never Mix Scopes**: Keep platform and tenant logic separate
2. **Explicit Queries**: Platform queries should intentionally omit tenant filters
3. **Clear Authorization**: Always use `requireSystemSuperUser()` for platform routes
4. **Document Changes**: Update this documentation when adding new platform features

---

## Troubleshooting

### Issue: "Access denied: System super user privileges required"

**Cause**: User is not a system super user.

**Solution**: 
```sql
UPDATE users SET is_system_super_user = true WHERE email = 'user@example.com';
```

### Issue: Tenants stuck in "pending" status

**Cause**: No system super user has approved them.

**Solution**: Log in as system super user and approve tenants via `/platform/tenants`.

### Issue: Platform audit logs not appearing

**Cause**: Platform actions may not be logging properly.

**Solution**: Check that `createPlatformAuditLog()` is being called in platform actions.

### Issue: Tenant users cannot log in after approval

**Cause**: Tenant may be inactive or deleted.

**Solution**: Check tenant `is_active` and `deleted_at` fields. Activate tenant if needed.

---

## Future Enhancements

### Planned Features

1. **Subscription Integration**: Connect SaaS metadata to billing system
2. **Automated Approval**: Rules-based automatic tenant approval
3. **Tenant Analytics**: Platform-level analytics and reporting
4. **Bulk Operations**: Bulk approve/reject/activate tenants
5. **Email Notifications**: Notify tenants of approval/rejection status

### Extensibility

The platform admin system is designed to be extensible:

- **New Actions**: Add new platform actions in `app/actions/platform.ts`
- **New Routes**: Add new routes under `/platform/*`
- **New Metadata**: Add new SaaS metadata fields to tenants table
- **New Audit Types**: Extend platform audit logs with new action types

---

## Conclusion

The Platform Admin system provides a secure, separate control plane for managing the SaaS platform. It maintains strict separation from tenant-scoped operations while providing comprehensive tenant management, approval workflows, and audit logging.

For questions or issues, refer to this documentation or contact the development team.

