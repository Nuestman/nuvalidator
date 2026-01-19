# NuValidator Testing Guide

## Moving NuValidator to Independent Location

NuValidator should be moved outside the parent `v0-church-financial-system` folder to be completely independent. Here's how to do it safely:

### Step 1: Close All Processes

Before moving, ensure nothing is using the folder:

1. **Close any terminals/IDEs** that have the nuvalidator folder open
2. **Stop any running dev servers**:
   ```powershell
   # Check if port 17012 is in use
   netstat -ano | findstr :17012
   
   # If something is using it, kill the process (replace PID with actual process ID)
   taskkill /PID <PID> /F
   ```
3. **Close VS Code/Cursor** if it has the folder open
4. **Close any file explorers** with the folder open

### Step 2: Move the Folder

Once all processes are closed:

```powershell
# From the parent directory (v0-church-financial-system)
cd ..
Move-Item -Path "v0-church-financial-system\nuvalidator" -Destination "nuvalidator"
```

Or manually:
1. Navigate to `C:\Users\nusma\`
2. Cut the `nuvalidator` folder from `v0-church-financial-system\nuvalidator`
3. Paste it at `C:\Users\nusma\nuvalidator`

### Step 3: Initialize Git Repository (Optional)

If you want it as a separate repository:

```powershell
cd C:\Users\nusma\nuvalidator
git init
git add .
git commit -m "Initial commit: NuValidator v1.0.0"
```

### Step 4: Set Up Environment

1. **Create `.env.local`**:
   ```bash
   cd C:\Users\nusma\nuvalidator
   cp .env.local.example .env.local
   ```

2. **Edit `.env.local`** with your database URL:
   ```env
   DATABASE_URL=postgresql://user:password@host/database?sslmode=require
   NEXT_PUBLIC_APP_URL=http://localhost:17012
   ```

### Step 5: Run Database Migrations

Connect to your database and run the migration scripts in order:

1. `scripts/001_products_schema.sql`
2. `scripts/002_add_product_id_to_validation.sql`
3. `scripts/003_generalize_validation_schema.sql`
4. `scripts/031_validation_tracking_schema.sql`
5. `scripts/032_add_early_launch_to_submissions.sql`
6. `scripts/033_add_launch_date_to_validation.sql`
7. `scripts/034_add_early_launch_to_interviews.sql`
8. `scripts/035_add_follow_ups_to_submissions.sql`

### Step 6: Start Development Server

```powershell
cd C:\Users\nusma\nuvalidator
npm run dev
```

The server will start on `http://localhost:17012`

## Testing Checklist

### 1. Basic Setup Test
- [ ] Server starts without errors
- [ ] Can access `http://localhost:17012`
- [ ] Can access `http://localhost:17012/platform` (requires login)

### 2. Product Management Test
- [ ] Create a new product via `/platform/products/new`
- [ ] View product list at `/platform/products`
- [ ] Edit a product
- [ ] View product details

### 3. Validation System Test
- [ ] Access product validation dashboard at `/platform/products/[id]/validation`
- [ ] Create a new interview
- [ ] View interview list
- [ ] Access public form at `/validation/[product-slug]`
- [ ] Submit a test form submission

### 4. Database Test
- [ ] Verify products are saved to database
- [ ] Verify interviews are saved with correct `product_id`
- [ ] Verify form submissions are saved with correct `product_id`

### 5. Analytics Test
- [ ] View analytics tab (should work even with no data)
- [ ] View insights tab
- [ ] Check that all queries filter by `product_id`

## Troubleshooting

### "Folder in Use" Error

If you get this error when moving:
1. Close all file explorers
2. Close VS Code/Cursor
3. Close all terminal windows
4. Check Task Manager for any Node.js processes
5. Restart your computer if needed

### Port Already in Use

If port 17012 is already in use:
```powershell
# Find what's using it
netstat -ano | findstr :17012

# Kill the process (replace PID)
taskkill /PID <PID> /F
```

### Database Connection Errors

- Verify `DATABASE_URL` is correct in `.env.local`
- Check database is accessible
- Ensure SSL mode is correct (Neon requires `?sslmode=require`)

### Import Errors

If you get module not found errors:
```powershell
# Reinstall dependencies
npm install
```

## Next Steps After Testing

Once everything works:
1. Create a separate Git repository for NuValidator
2. Set up your production database
3. Deploy to your hosting platform
4. Create your first product and start validating!

