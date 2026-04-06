-- =============================================================================
-- FILE  : 0006_rollback.sql
-- WHAT  : Reverts the changes made by 0006_role_and_rls_upgrade.sql.
--         Restores the original user_role enum, legacy RLS policies,
--         and original function bodies.
--
-- ⚠️  DO NOT run this file automatically or as part of a migration chain.
--     It is an emergency recovery script only.
--     Run it manually in the Supabase SQL editor if 0006 needs to be reversed.
--
-- ⚠️  IMPORTANT: Any users who were 'cleaner' before 0006 were migrated to
--     'receptionist'. Rolling back the enum will NOT automatically return them
--     to 'cleaner'. You must manually reassign them if required.
--
-- STEP ORDER:
--   1. Drop new RLS policies
--   2. Restore user_role enum to (admin, receptionist, cleaner)
--   3. Restore original RLS policies
--   4. Restore original function bodies
-- =============================================================================


-- =============================================================================
-- ROLLBACK STEP 1 : DROP NEW RLS POLICIES
-- =============================================================================

DROP POLICY IF EXISTS "profiles_select_authenticated"     ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_admin_only"        ON public.profiles;

DROP POLICY IF EXISTS "rooms_select_all_staff"            ON public.rooms;
DROP POLICY IF EXISTS "rooms_insert_admin_manager"        ON public.rooms;
DROP POLICY IF EXISTS "rooms_update_operations_staff"     ON public.rooms;
DROP POLICY IF EXISTS "rooms_delete_admin_only"           ON public.rooms;

DROP POLICY IF EXISTS "guests_select_operations_staff"    ON public.guests;
DROP POLICY IF EXISTS "guests_insert_operations_staff"    ON public.guests;
DROP POLICY IF EXISTS "guests_update_operations_staff"    ON public.guests;
DROP POLICY IF EXISTS "guests_delete_admin_only"          ON public.guests;

DROP POLICY IF EXISTS "bookings_select_operations_staff"  ON public.bookings;
DROP POLICY IF EXISTS "bookings_insert_operations_staff"  ON public.bookings;
DROP POLICY IF EXISTS "bookings_update_operations_staff"  ON public.bookings;
DROP POLICY IF EXISTS "bookings_delete_admin_only"        ON public.bookings;

DROP POLICY IF EXISTS "app_settings_select_authenticated" ON public.app_settings;
DROP POLICY IF EXISTS "app_settings_update_admin_only"    ON public.app_settings;


-- =============================================================================
-- ROLLBACK STEP 2 : RESTORE ORIGINAL user_role ENUM
-- Strategy mirrors the forward migration: create old type, migrate column, swap.
-- manager → receptionist (managers become receptionists in the old model).
-- receptionist → receptionist (unchanged).
-- admin → admin (unchanged).
--
-- ⚠️  DEPENDENCY NOTE: The functions created by 0006 (handle_new_user,
--     check_in_guest, update_room_status) all have DECLARE variables of type
--     public.user_role, so they create pg_depend entries on the current type.
--     DROP TYPE will fail unless we drop the functions first.
--     Dropping handle_new_user() CASCADE also drops the trigger; we recreate it.
-- =============================================================================

-- Drop functions created by 0006 to clear pg_depend entries on user_role.
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.check_in_guest(BIGINT, TEXT, TEXT, DATE, DATE) CASCADE;
DROP FUNCTION IF EXISTS public.update_room_status(BIGINT, public.room_status) CASCADE;

-- Create the legacy enum type with the original three values.
CREATE TYPE public.user_role_legacy AS ENUM ('admin', 'receptionist', 'cleaner');

ALTER TABLE public.profiles
  ALTER COLUMN role DROP DEFAULT;

ALTER TABLE public.profiles
  ALTER COLUMN role TYPE public.user_role_legacy
  USING CASE role::text
    WHEN 'admin'   THEN 'admin'::public.user_role_legacy
    ELSE                'receptionist'::public.user_role_legacy
    -- Note: 'manager' maps back to 'receptionist' — there is no manager in the legacy model.
    -- If you need to recover original cleaner accounts, UPDATE them manually after this step.
  END;

ALTER TABLE public.profiles
  ALTER COLUMN role SET DEFAULT 'receptionist'::public.user_role_legacy;

DROP TYPE public.user_role;
ALTER TYPE public.user_role_legacy RENAME TO user_role;


-- =============================================================================
-- ROLLBACK STEP 3 : RESTORE ORIGINAL RLS POLICIES
-- These reproduce the policies from 0002_policies.sql exactly.
-- =============================================================================

-- profiles
CREATE POLICY "Enable read for authenticated users"
  ON public.profiles FOR SELECT TO authenticated
  USING (true);

-- rooms
CREATE POLICY "Enable read for authenticated users"
  ON public.rooms FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins and Receptionists can update rooms fully"
  ON public.rooms FOR UPDATE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'receptionist')
  );

-- guests
CREATE POLICY "Admin/Receptionist can manage guests"
  ON public.guests FOR ALL TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'receptionist')
  );

-- bookings
CREATE POLICY "Prevent cleaners from viewing bookings"
  ON public.bookings FOR SELECT TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) != 'cleaner'
  );

CREATE POLICY "Admin/Receptionist can manage bookings"
  ON public.bookings FOR ALL TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'receptionist')
  );

-- app_settings
CREATE POLICY "Enable read for authenticated users"
  ON public.app_settings FOR SELECT TO authenticated
  USING (true);


-- =============================================================================
-- ROLLBACK STEP 4 : RESTORE ORIGINAL FUNCTION BODIES
-- Reproduced from 0005_fix_auth_trigger.sql (the authoritative version).
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  normalized_role public.user_role;
BEGIN
  normalized_role := CASE lower(COALESCE(NULLIF(new.raw_user_meta_data->>'role', ''), 'receptionist'))
    WHEN 'admin'        THEN 'admin'::public.user_role
    WHEN 'receptionist' THEN 'receptionist'::public.user_role
    WHEN 'cleaner'      THEN 'cleaner'::public.user_role
    ELSE                     'receptionist'::public.user_role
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


-- Restore check_in_guest without explicit role check (original version).
-- Update the parameter names and return type to match 0003_functions.sql if they differ.
CREATE OR REPLACE FUNCTION public.check_in_guest(
  p_room_id       BIGINT,
  p_guest_name    TEXT,
  p_guest_contact TEXT,
  p_check_in      DATE,
  p_check_out     DATE
) RETURNS BIGINT AS $$
DECLARE
  new_guest_id   BIGINT;
  new_booking_id BIGINT;
BEGIN
  INSERT INTO public.guests (name, contact)
  VALUES (p_guest_name, p_guest_contact)
  RETURNING id INTO new_guest_id;

  INSERT INTO public.bookings (room_id, guest_id, check_in_date, check_out_date, status)
  VALUES (p_room_id, new_guest_id, p_check_in, p_check_out, 'Active')
  RETURNING id INTO new_booking_id;

  UPDATE public.rooms SET status = 'Occupied' WHERE id = p_room_id;

  RETURN new_booking_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


CREATE OR REPLACE FUNCTION public.update_room_status(
  p_room_id    BIGINT,
  p_new_status public.room_status
) RETURNS VOID AS $$
BEGIN
  UPDATE public.rooms
  SET status = p_new_status
  WHERE id = p_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Recreate the auth trigger that was dropped when we dropped handle_new_user().
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
