# Version Management Guide

This document explains how versioning works in NuValidator.

## Overview

The system uses **Semantic Versioning** (SemVer) and automatically syncs the version from `package.json` to the UI. When you update the version in `package.json`, it automatically appears throughout the application.

## Version Format

Follow [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`

- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

Example: `1.2.3`

## How It Works

### 1. Version Source
The version is stored in `package.json`:
```json
{
  "version": "0.1.0"
}
```

### 2. Version Utility
The `lib/version.ts` file automatically reads from `package.json`:
```typescript
import packageJson from "@/package.json"
export function getAppVersion(): string {
  return packageJson.version
}
```

### 3. UI Display
The version appears in:
- **Settings Page** (`/dashboard/settings`): In the "System Information" card
- **Dashboard Navigation Footer**: In the sidebar footer (desktop and mobile)

### 4. Changelog
All version changes should be documented in `CHANGELOG.md` following the [Keep a Changelog](https://keepachangelog.com/) format.

## Updating the Version

### Step 1: Update package.json
```json
{
  "version": "0.2.0"
}
```

### Step 2: Update CHANGELOG.md
Add a new section for the version (use today's date):
```markdown
## [0.2.0] - 2025-12-19

### Added
- New feature X
- New feature Y

### Changed
- Improved performance of feature Z

### Fixed
- Fixed bug in feature A
```

### Step 3: Commit Changes
```bash
git add package.json CHANGELOG.md
git commit -m "chore: bump version to 0.2.0"
git tag -a v0.2.0 -m "Version 0.2.0"
```

## Automatic Sync

The version is automatically synced from `package.json` to the UI:
- ✅ No manual updates needed in UI components
- ✅ Single source of truth (`package.json`)
- ✅ Type-safe with TypeScript
- ✅ Works in both server and client components

## Best Practices

1. **Always update CHANGELOG.md** when changing version
2. **Follow SemVer** for version increments
3. **Tag releases** in git when creating a new version
4. **Test version display** after updating (check Settings page and nav footer)

## Version Display Locations

| Location | Component | Visibility |
|----------|-----------|------------|
| Settings Page | `app/dashboard/settings/page.tsx` | All users |
| Dashboard Sidebar Footer | `components/dashboard-nav.tsx` | All users (desktop) |
| Mobile Navigation Footer | `components/dashboard-nav.tsx` | All users (mobile) |

## Troubleshooting

### Version not updating in UI
1. Check that `package.json` version is updated
2. Restart the development server
3. Clear Next.js cache: `rm -rf .next`
4. Rebuild: `npm run build`

### TypeScript errors with package.json import
- Ensure `tsconfig.json` has `"resolveJsonModule": true`
- Ensure `package.json` is in the `include` array

### Version shows as undefined
- Check that `lib/version.ts` is correctly importing from `package.json`
- Verify the import path matches your `tsconfig.json` paths configuration

