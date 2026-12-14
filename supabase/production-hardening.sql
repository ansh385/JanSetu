-- JanSetu production Data API hardening.
-- Applied to Supabase project zuqzcldrrappdzprfemq on 2026-12-14.
-- Re-run only against the JanSetu production schema after reviewing current grants/policies.

-- Anonymous clients may read only fields required by the approved public feed/map.
REVOKE SELECT ON TABLE public.reports FROM anon;
GRANT SELECT (
  reference_code,
  title,
  category,
  locality,
  status,
  moderation_status,
  created_at,
  latitude,
  longitude
) ON TABLE public.reports TO anon;

-- Signed-in clients also get only the fields used by the feed and tracking UI.
REVOKE SELECT ON TABLE public.reports FROM authenticated;
GRANT SELECT (
  reference_code,
  title,
  category,
  locality,
  status,
  moderation_status,
  created_at,
  latitude,
  longitude
) ON TABLE public.reports TO authenticated;

-- Citizens must submit through submit_report(), which enforces auth, validation,
-- duplicate/spam checks and per-user rate limiting. Do not allow direct table writes.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.reports FROM authenticated;
GRANT SELECT ON TABLE public.reports TO authenticated;

-- One read policy: anonymous users see approved reports; signed-in users also
-- see their own reports. The policy does not grant table/column privileges.
DROP POLICY IF EXISTS "reports public approved feed" ON public.reports;
DROP POLICY IF EXISTS "reports select own" ON public.reports;
CREATE POLICY "reports approved or owned"
ON public.reports
FOR SELECT
TO anon, authenticated
USING (
  moderation_status = 'approved'
  OR ((select auth.uid()) IS NOT NULL AND user_id = (select auth.uid()))
);
