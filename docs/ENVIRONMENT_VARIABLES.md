# Environment Variables Guide

## Why Your System Still Connects

Even after commenting out `.env`, the database still connects because Next.js loads environment variables from multiple sources in priority order:

1. **System Environment Variables** (highest priority - set in OS/PowerShell)
2. **`.env.local`** (gitignored, overrides `.env`)
3. **`.env.development`** / **`.env.production`** (environment-specific)
4. **`.env`** (lowest priority)

## Recommended Setup for Development

Create a `.env.local` file (this is gitignored and won't be committed):

```env
# Development Database (Development Branch) - uncomment to use
DATABASE_URL=postgresql://user:password@ep-xxx-dev-pooler.neon.tech/dbname?sslmode=require

# Production Database (Production Branch) - comment out dev, uncomment to use
# DATABASE_URL=postgresql://user:password@ep-xxx-prod-pooler.neon.tech/dbname?sslmode=require

# Application
NODE_ENV=development
PORT=17012
```

Simply comment/uncomment the appropriate `DATABASE_URL` line to switch between branches.

## Environment Variables Reference

### Database Connection

| Variable | Purpose | When to Use |
|----------|---------|-------------|
| `DATABASE_URL` | Database connection URL | **Primary variable** - set in `.env.local` |
| `POSTGRES_URL` | Alternative PostgreSQL URL | Fallback option |
| `POSTGRES_PRISMA_URL` | Prisma-compatible URL | Fallback option |
| `POSTGRES_URL_NON_POOLING` | Non-pooling connection | Fallback option |

The system tries these in order: `DATABASE_URL` → `POSTGRES_URL` → `POSTGRES_PRISMA_URL` → `POSTGRES_URL_NON_POOLING`

### Gmail SMTP Configuration (for Email Notifications)

| Variable | Purpose | Example |
|----------|---------|---------|
| `SMTP_HOST` | SMTP server hostname | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_SECURE` | Use TLS/SSL | `false` (for port 587) |
| `SMTP_USER` | Gmail email address | `your-email@gmail.com` |
| `SMTP_PASSWORD` | Gmail App Password | See setup instructions below |
| `SMTP_FROM_NAME` | Display name for emails | `NuValidator` |
| `SMTP_FROM_EMAIL` | From email address | `your-email@gmail.com` |

**Setup Instructions:**
1. Enable 2-Step Verification on your Google account
2. Generate an App Password: https://myaccount.google.com/apppasswords
3. Use your Gmail address as `SMTP_USER`
4. Use the generated App Password as `SMTP_PASSWORD` (not your regular password)
5. Add all variables to your `.env.local` file

## Checking Your Current Configuration

When the server starts, you'll see:
```
- Database:         Neon PostgreSQL (ep-xxx-xxx)
```

This shows which database endpoint you're connected to.

## Clearing Environment Variables

To ensure `.env.local` or system variables aren't interfering:

1. **Check system variables**:
   ```powershell
   $env:DATABASE_URL
   ```

2. **Remove system variables** (if set):
   ```powershell
   Remove-Item Env:\DATABASE_URL
   ```

3. **Check for .env.local**:
   ```powershell
   Test-Path .env.local
   ```

4. **Clear Next.js cache**:
   ```powershell
   Remove-Item -Recurse -Force .next
   npm run dev
   ```

## Best Practices

1. ✅ Use `.env.local` for local development (gitignored)
2. ✅ Set `DATABASE_URL` in `.env.local` and comment/uncomment to switch branches
3. ✅ Never commit `.env.local` to git
4. ✅ Use `.env.example` to document required variables
5. ✅ Set production variables in Vercel dashboard

