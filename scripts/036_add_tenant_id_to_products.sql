-- Add tenant_id to products table for tenant-scoped product management
-- This migration enables multi-tenant product validation where each tenant
-- can create and manage their own products

-- Step 1: Add tenant_id column (nullable initially to allow migration)
ALTER TABLE products
ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE;

-- Step 2: Create index for tenant_id lookups
CREATE INDEX IF NOT EXISTS idx_products_tenant_id ON products(tenant_id);

-- Step 3: For existing products (if any), we need to assign them to a tenant
-- Option A: Assign to first tenant if exists, otherwise leave NULL for system super user products
DO $$
DECLARE
  first_tenant_id INTEGER;
BEGIN
  -- Get first tenant ID
  SELECT id INTO first_tenant_id FROM tenants ORDER BY id ASC LIMIT 1;
  
  -- If products exist without tenant_id and we have a tenant, assign to first tenant
  -- This is a migration path - in production, existing products should be manually assigned
  IF first_tenant_id IS NOT NULL THEN
    UPDATE products
    SET tenant_id = first_tenant_id
    WHERE tenant_id IS NULL;
  END IF;
END $$;

-- Step 4: Drop old unique constraints (name and slug were globally unique)
ALTER TABLE products
DROP CONSTRAINT IF EXISTS products_name_key,
DROP CONSTRAINT IF EXISTS products_slug_key;

-- Step 5: Add new unique constraints that are tenant-scoped
-- Name can be unique per tenant (different tenants can have same product name)
ALTER TABLE products
ADD CONSTRAINT products_tenant_name_unique UNIQUE (tenant_id, name);

-- Slug can be unique per tenant (different tenants can have same slug)
ALTER TABLE products
ADD CONSTRAINT products_tenant_slug_unique UNIQUE (tenant_id, slug);

-- Step 6: Make tenant_id NOT NULL (after migration)
-- Note: This will fail if there are still NULL tenant_ids
-- Adjust based on your migration strategy
-- For now, we keep it nullable to allow system super users to create global products if needed
-- But in practice, all tenant users should have tenant_id, and system super users 
-- should assign products to specific tenants

-- Optional: If you want to enforce NOT NULL after migration, uncomment:
-- ALTER TABLE products
-- ALTER COLUMN tenant_id SET NOT NULL;

-- Step 7: Update the schema comment
COMMENT ON COLUMN products.tenant_id IS 'The tenant that owns this product. Products are tenant-scoped.';