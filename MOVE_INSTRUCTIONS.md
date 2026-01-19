# Moving NuValidator to Independent Location

## Quick Move Instructions

To make NuValidator completely independent, move it outside the parent `v0-church-financial-system` folder.

### Option 1: Using PowerShell (Recommended)

1. **Close everything**:
   - Close VS Code/Cursor
   - Close all terminal windows
   - Stop any running dev servers
   - Close file explorer windows

2. **Open a NEW PowerShell window** (not in the project directory)

3. **Run these commands**:
   ```powershell
   # Navigate to parent directory
   cd C:\Users\nusma
   
   # Move the folder
   Move-Item -Path "v0-church-financial-system\nuvalidator" -Destination "nuvalidator"
   
   # Navigate to the new location
   cd nuvalidator
   
   # Verify it worked
   Get-Location
   ```

### Option 2: Manual Move

1. **Close all applications** that might be using the folder
2. **Open File Explorer**
3. Navigate to `C:\Users\nusma\v0-church-financial-system\`
4. **Right-click** on the `nuvalidator` folder
5. **Cut** (Ctrl+X)
6. Navigate to `C:\Users\nusma\`
7. **Paste** (Ctrl+V)

### If You Get "Folder in Use" Error

1. **Check Task Manager**:
   - Press `Ctrl+Shift+Esc`
   - Look for Node.js processes
   - End any processes related to nuvalidator

2. **Close all terminals/IDEs**:
   - Close VS Code/Cursor completely
   - Close all PowerShell/Command Prompt windows

3. **Check for file locks**:
   ```powershell
   # Find processes using the folder
   Get-Process | Where-Object {$_.Path -like "*nuvalidator*"}
   ```

4. **Restart your computer** if needed (last resort)

### After Moving

1. **Open the new location** in your IDE:
   ```powershell
   cd C:\Users\nusma\nuvalidator
   code .  # or cursor .
   ```

2. **Verify port 17012 is free**:
   ```powershell
   netstat -ano | findstr :17012
   ```

3. **Set up environment**:
   ```powershell
   # Copy environment template
   Copy-Item .env.local.example .env.local
   
   # Edit .env.local with your database URL
   ```

4. **Start testing**:
   ```powershell
   npm run dev
   ```

The server will start on `http://localhost:17012`

---

**Note**: After moving, NuValidator is completely independent. You can:
- Initialize a new Git repository
- Deploy it separately
- Use it without any connection to the parent ChurchMGT project

