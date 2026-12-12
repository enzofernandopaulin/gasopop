-- Allow the location-first, no-account app to accept community price reports.
-- Anonymous reports do not receive points because user_id is NULL.
CREATE POLICY "price_reports_insert_anonymous"
ON public.price_reports
FOR INSERT
TO anon
WITH CHECK (user_id IS NULL AND source = 'user');
