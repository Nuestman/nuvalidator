# NuValidator

**Version 1.0.0**

A SaaS customer validation platform for product discovery and market validation. NuValidator helps you systematically collect, analyze, and act on customer feedback across multiple products.

## 🎯 Overview

NuValidator is a comprehensive platform for conducting customer validation interviews, collecting online form submissions, tracking insights, and analyzing validation data. It's designed to support multiple products, allowing you to validate different products or features within a single system.

### Key Features

- **Multi-Product Support**: Validate multiple products from a single platform
- **Customer Interviews**: Conduct and track one-on-one customer interviews
- **Online Forms**: Collect validation data through public-facing forms
- **Analytics & Insights**: Comprehensive analytics dashboard with charts and statistics
- **Early Launch Lists**: Build and manage lists of interested customers
- **Follow-up Management**: Track and manage follow-up actions
- **Pattern Recognition**: Identify pain points and solution patterns across interviews

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database (Neon recommended)
- System super user account

### Installation

1. **Clone and navigate to the project**:
   ```bash
   cd nuvalidator
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.local.example .env.local
   ```
   Edit `.env.local` and add your:
   - `DATABASE_URL` - PostgreSQL connection string
   - `NEXT_PUBLIC_APP_URL` - Your application URL
   - Email configuration (for launch announcements)

4. **Set up the database**:
   Run the migration scripts in order:
   ```bash
   # Run scripts in scripts/ directory:
   # 1. 001_products_schema.sql
   # 2. 002_add_product_id_to_validation.sql
   # 3. 003_generalize_validation_schema.sql
   # 4. 031_validation_tracking_schema.sql (and subsequent validation scripts)
   ```

5. **Create a system super user**:
   Use your existing user management system or create a super user directly in the database.

6. **Start the development server**:
   ```bash
   npm run dev
   ```

7. **Access the platform**:
   - Platform Admin: `http://localhost:17012/platform`
   - Public Validation Form: `http://localhost:17012/validation/[product-slug]`

For detailed setup instructions, see [docs/SETUP_INSTRUCTIONS.md](./docs/SETUP_INSTRUCTIONS.md).

## 📖 Documentation

See the [docs/](./docs/) directory for detailed documentation. For a complete index, see [docs/INDEX.md](./docs/INDEX.md).

### Quick Links
- **[Setup Instructions](./docs/SETUP_INSTRUCTIONS.md)** - Complete setup guide
- **[Validation Quick Start](./docs/VALIDATION_QUICK_START.md)** - Get started in 5 steps ⭐
- **[Customer Validation Guide](./docs/CUSTOMER_VALIDATION_GUIDE.md)** - The Mom Test framework
- **[Platform Admin Guide](./docs/PLATFORM_ADMIN.md)** - Platform administration
- **[Validation Analytics Guide](./docs/VALIDATION_ANALYTICS_GUIDE.md)** - Understanding analytics

### Validation System Features

The platform includes a built-in validation management system accessible via `/platform/products/[id]/validation`:

- **One-on-One Interviews** - Conduct and track structured customer interviews
- **Online Form Submissions** - Collect validation data through public-facing forms
- **Follow-up Management** - Track and manage follow-up actions
- **Validation Insights** - Pattern analysis and pain point identification
- **Analytics Dashboard** - Charts and statistics for validation data
- **Early Launch Lists** - Build and manage lists of interested customers
- **Launch Announcements** - Send bulk launch emails to early adopters

## 🏗️ Architecture

### Products

NuValidator is built around the concept of **products**. Each product can have its own:
- Validation interviews
- Form submissions
- Analytics and insights
- Early launch lists

### Database Schema

- `products` - Product definitions
- `customer_interviews` - One-on-one interviews
- `online_form_submissions` - Public form responses
- `validation_insights` - Aggregated insights
- `platform_launch_settings` - Launch date configuration

### Key Routes

- `/platform/products` - Product management
- `/platform/products/[id]/validation` - Product validation dashboard
- `/validation/[productSlug]` - Public validation form

## 🔧 Development

### Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL (Neon)
- **UI**: React 19, Tailwind CSS, shadcn/ui
- **Charts**: Recharts
- **Forms**: React Hook Form, Zod

### Scripts

```bash
npm run dev      # Start development server (port 17012)
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

## 📝 License

PROPRIETARY - © 2024 Nuestman. All rights reserved.

## 👤 Author

**Numan Usman**  
Company: Nuestman  
Website: https://www.nuvalidator.com

## 🧪 Testing

To test NuValidator, you should move it to an independent location outside the parent folder:

1. **Close all processes** using the folder (IDEs, terminals, dev servers)
2. **Move the folder** to `C:\Users\nusma\nuvalidator` (or your preferred location)
3. **Set up environment** variables (see [Setup Instructions](./docs/SETUP_INSTRUCTIONS.md))
4. **Run database migrations** (see [Testing Guide](./docs/TESTING_GUIDE.md))
5. **Start the server**: `npm run dev` (runs on port 17012)

For detailed testing instructions, see [docs/TESTING_GUIDE.md](./docs/TESTING_GUIDE.md).

---

**Note**: NuValidator is a multi-product validation platform. Each product has its own validation data, analytics, and insights. All validation features are product-scoped.
