# Changelog

All notable changes to NuValidator will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-12-XX

### Added

- **Product Management System**
  - Create, read, update, and delete products
  - Product pages (list, detail, new, edit)
  - Product form component with validation
  - Products navigation in platform admin

- **Multi-Product Validation System**
  - Product-scoped customer interviews
  - Product-scoped online form submissions
  - Product-specific analytics and insights
  - Product-aware early launch lists
  - Product-specific validation dashboards

- **Database Schema**
  - `products` table for product definitions
  - `product_id` foreign keys on all validation tables
  - Migration scripts for schema updates
  - Generalized schema (organization_name/organization_size)

- **Public Validation Forms**
  - Product-specific public forms at `/validation/[productSlug]`
  - Online interview form component
  - Form submission tracking

- **Validation Dashboard**
  - Comprehensive validation dashboard per product
  - Interviews management
  - Form submissions tracking
  - Early launch list management
  - Insights & patterns analysis
  - Analytics with charts and statistics

- **Documentation**
  - Complete setup guide
  - Customer validation guide (The Mom Test)
  - Validation analytics guide
  - Platform admin guide
  - Interview scripts and templates

### Changed

- Generalized terminology from "church" to "organization" throughout
- All validation functions now accept `productId` parameter
- Analytics and insights are product-scoped
- Email templates use product names dynamically

### Technical Details

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL (Neon)
- **UI**: React 19, Tailwind CSS, shadcn/ui
- **Charts**: Recharts
- **Forms**: React Hook Form, Zod

---

[1.0.0]: https://github.com/nuestman/nuvalidator/releases/tag/v1.0.0

