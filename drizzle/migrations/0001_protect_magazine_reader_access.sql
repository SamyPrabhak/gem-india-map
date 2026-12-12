REVOKE EXECUTE ON FUNCTION public.check_magazine_access(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_magazine_access(text) TO service_role;

CREATE OR REPLACE FUNCTION public.current_user_has_magazine_access()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.access_requests
    WHERE email = lower(trim(coalesce((select auth.jwt()) ->> 'email', '')))
      AND status = 'approved'
  )
$$;

REVOKE EXECUTE ON FUNCTION public.current_user_has_magazine_access() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_user_has_magazine_access() TO authenticated, service_role;