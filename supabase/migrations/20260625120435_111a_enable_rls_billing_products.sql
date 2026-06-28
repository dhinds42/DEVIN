-- Sprint 6: Enable RLS on billing_products table.
-- This table was created with rowsecurity = false (RLS off), meaning any
-- authenticated or anonymous user could read, insert, update, or delete
-- pricing records. Pricing catalog is public-read but admin-only write.

ALTER TABLE billing_products ENABLE ROW LEVEL SECURITY;

-- Anyone (including anonymous visitors) can read the active product catalog
CREATE POLICY "public_select_billing_products" ON billing_products
  FOR SELECT USING (true);

-- Only admins may create new products
CREATE POLICY "admin_insert_billing_products" ON billing_products
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

-- Only admins may update products
CREATE POLICY "admin_update_billing_products" ON billing_products
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
        AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

-- Only admins may delete products
CREATE POLICY "admin_delete_billing_products" ON billing_products
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
        AND profiles.role = 'admin'
    )
  );
