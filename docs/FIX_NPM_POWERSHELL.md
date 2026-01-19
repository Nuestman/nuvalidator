# Fix npm PowerShell Execution Policy Issue

## Problem
PowerShell is blocking npm because script execution is disabled. This is a Windows security feature.

## Solution Options

### Option 1: Change Execution Policy for Current User (Recommended)
Run this command in PowerShell (as Administrator if needed):

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

When prompted, type `Y` and press Enter.

**What this does:**
- `RemoteSigned`: Allows local scripts to run, but downloaded scripts must be signed
- `Scope CurrentUser`: Only affects your user account (safe, doesn't affect system-wide)

### Option 2: Bypass for Current Session Only (Quick Test)
If you just want to test npm without changing policy permanently:

```powershell
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process
```

This only affects the current PowerShell window.

### Option 3: Use Command Prompt (CMD) Instead
If you prefer not to change PowerShell settings:

1. Open **Command Prompt** (cmd.exe) instead of PowerShell
2. Navigate to your project: `cd C:\Users\nusma\churchflow` (or your project directory)
3. Run npm commands normally: `npm install`

### Option 4: Run PowerShell as Administrator (If Option 1 doesn't work)
1. Right-click PowerShell → "Run as Administrator"
2. Run: `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`
3. Type `Y` when prompted
4. Close and reopen PowerShell normally

## After Fixing

Once you've applied the fix, test it:

```powershell
npm --version
npm install
```

## Why This Happens

Windows PowerShell has execution policies to prevent malicious scripts from running. npm uses PowerShell scripts, so it needs permission to execute them. The `RemoteSigned` policy is a good balance between security and functionality.

