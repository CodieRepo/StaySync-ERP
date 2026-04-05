-- 0005_fix_auth_trigger.sql
-- Makes the auth profile trigger schema-safe for Supabase Auth user creation.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  normalized_role public.user_role;
BEGIN
  normalized_role := CASE lower(COALESCE(NULLIF(new.raw_user_meta_data->>'role', ''), 'receptionist'))
    WHEN 'admin' THEN 'admin'::public.user_role
    WHEN 'cleaner' THEN 'cleaner'::public.user_role
    ELSE 'receptionist'::public.user_role
  END;

  INSERT INTO public.profiles (id, name, role)
  VALUES (
    new.id,
    COALESCE(NULLIF(new.raw_user_meta_data->>'name', ''), 'User'),
    normalized_role
  )
  ON CONFLICT (id) DO UPDATE
    SET name = EXCLUDED.name,
        role = EXCLUDED.role;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
