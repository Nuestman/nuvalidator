# NuValidator Setup Instructions

Complete guide for setting up NuValidator from scratch.

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL database (Neon recommended for serverless)
- Git (for version control)

## Step 1: Environment Setup

1. **Copy environment template**:
   ```bash
   cp .env.local.example .env.local
   ```

2. **Configure environment variables** in `.env.local`:
   ```env
   # Database
   DATABASE_URL=postgresql://user:password@host/database

   # Application
   NEXT_PUBLIC_APP_URL=http://localhost:17012

   # Email (for launch announcements)
   SMTP_HOST=smtp.example.com
   SMTP_PORT=587
   SMTP_USER=your-email@example.com
   SMTP_PASSWORD=your-password
   SMTP_FROM=noreply@nuvalidator.com
   ```

## Step 2: Database Setup

### Option A: Neon (Recommended)

1. Create a new Neon project
2. Copy the connection string
3. Add to `.env.local` as `DATABASE_URL`

### Option B: Local PostgreSQL

1. Install PostgreSQL locally
2. Create a new database:
   ```sql
   CREATE DATABASE nuvalidator;
   ```
3. Update `DATABASE_URL` in `.env.local`

## Step 3: Run Database Migrations

Run the migration scripts in order:

```bash
# Connect to your database and run:
# 1. scripts/001_products_schema.sql
# 2. scripts/002_add_product_id_to_validation.sql
# 3. scripts/003_generalize_validation_schema.sql
# 4. scripts/031_validation_tracking_schema.sql
# 5. scripts/032_add_early_launch_to_submissions.sql
# 6. scripts/033_add_launch_date_to_validation.sql
# 7. scripts/034_add_early_launch_to_interviews.sql
# 8. scripts/035_add_follow_ups_to_submissions.sql
```

**Important**: Run scripts in numerical order to ensure dependencies are met.

## Step 4: Create System Super User

You need a system super user to access the platform admin. Create one in your database:

```sql
-- Update an existing user to be a system super user
UPDATE users 
SET is_system_super_user = true 
WHERE email = 'your-email@example.com';

-- Or create a new user (adjust based on your auth system)
INSERT INTO users (email, full_name, is_system_super_user, is_active, email_verified)
VALUES ('admin@nuvalidator.com', 'Admin User', true, true, true);
```

## Step 5: Install Dependencies

```bash
npm install
```

## Step 6: Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:17012`

## Step 7: Create Your First Product

1. Log in as a system super user
2. Navigate to `/platform/products`
3. Click "New Product"
4. Fill in:
   - **Name**: Your product name (e.g., "ChurchMGT")
   - **Slug**: URL-friendly identifier (e.g., "churchmgt")
   - **Description**: Optional description
   - **Status**: Active

5. Save the product

## Step 8: Access Validation System

1. Go to `/platform/products/[your-product-id]/validation`
2. You'll see the validation dashboard
3. Share the public form at `/validation/[your-product-slug]`

## Troubleshooting

### Database Connection Issues

- Verify `DATABASE_URL` is correct
- Check database is accessible
- Ensure SSL mode is correct (Neon requires SSL)

### Authentication Issues

- Verify user has `is_system_super_user = true`
- Check user is active and email verified
- Clear browser cookies and try again

### Port Already in Use

Change the port in `package.json`:
```json
"dev": "next dev --turbo -p 17013"
```

## Next Steps

- Read the [Validation Guide](./CUSTOMER_VALIDATION_GUIDE.md)
- Check [Platform Admin](./PLATFORM_ADMIN.md) documentation
- Review [Validation Analytics](./VALIDATION_ANALYTICS_GUIDE.md) guide
