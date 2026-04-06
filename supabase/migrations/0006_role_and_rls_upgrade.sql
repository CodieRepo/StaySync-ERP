-- =============================================================================
-- FILE  : 0006_role_and_rls_upgrade.sql
-- WHAT  : Upgrades the role model from (admin / receptionist / cleaner)
--         to (admin / manager / receptionist).
--         Rewrites all RLS policies with explicit per-operation rules.
--         Hardens SECURITY DEFINER RPCs with internal role checks.
-- SAFE  : Existing cleaner accounts are migrated to receptionist.
--         No data is deleted. The enum is recreated cleanly.
-- ROLLBACK : See 0006_rollback.sql before running in production.
-- =============================================================================


-- =============================================================================
-- PART A : DROP ALL LEGACY RLS POLICIES  ← must happen BEFORE ALTER COLUMN
-- =============================================================================
-- PostgreSQL tracks cross-table policy dependencies: a policy on `rooms` that
-- does (SELECT role FROM public.profiles WHERE id = auth.uid()) creates a
-- pg_depend entry on profiles.role. ALTER COLUMN TYPE will fail unless every
-- policy that references that column is dropped first.
-- All DROPs use IF EXISTS so the script is idempotent.
-- =============================================================================

-- profiles
DROP POLICY IF EXISTS "Enable read for authenticated users"             ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_authenticated"                   ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"                             ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_admin_others"                    ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_admin_only"                      ON public.profiles;

-- rooms  (includes the policy that blocks ALTER COLUMN TYPE on profiles.role)
DROP POLICY IF EXISTS "Enable read for authenticated users"             ON public.rooms;
DROP POLICY IF EXISTS "Admins and Receptionists can update rooms fully" ON public.rooms;
DROP POLICY IF EXISTS "rooms_select_all_staff"                          ON public.rooms;
DROP POLICY IF EXISTS "rooms_insert_admin_manager"                      ON public.rooms;
DROP POLICY IF EXISTS "rooms_update_operations_staff"                   ON public.rooms;
DROP POLICY IF EXISTS "rooms_delete_admin_only"                         ON public.rooms;

-- guests
DROP POLICY IF EXISTS "Admin/Receptionist can manage guests"            ON public.guests;
DROP POLICY IF EXISTS "Enable read for authenticated users"             ON public.guests;
DROP POLICY IF EXISTS "guests_select_operations_staff"                  ON public.guests;
DROP POLICY IF EXISTS "guests_insert_operations_staff"                  ON public.guests;
DROP POLICY IF EXISTS "guests_update_operations_staff"                  ON public.guests;
DROP POLICY IF EXISTS "guests_delete_admin_only"                        ON public.guests;

-- bookings
DROP POLICY IF EXISTS "Prevent cleaners from viewing bookings"          ON public.bookings;
DROP POLICY IF EXISTS "Admin/Receptionist can manage bookings"          ON public.bookings;
DROP POLICY IF EXISTS "Enable read for authenticated users"             ON public.bookings;
DROP POLICY IF EXISTS "bookings_select_operations_staff"                ON public.bookings;
DROP POLICY IF EXISTS "bookings_insert_operations_staff"                ON public.bookings;
DROP POLICY IF EXISTS "bookings_update_operations_staff"                ON public.bookings;
DROP POLICY IF EXISTS "bookings_delete_admin_only"                      ON public.bookings;

-- app_settings
DROP POLICY IF EXISTS "Enable read for authenticated users"             ON public.app_settings;
DROP POLICY IF EXISTS "app_settings_select_authenticated"               ON public.app_settings;
DROP POLICY IF EXISTS "app_settings_update_admin_only"                  ON public.app_settings;


-- =============================================================================
-- PART B : UPGRADE THE user_role ENUM
-- Strategy : Create a new enum type, migrate the column using a CASE USING
--            clause (handles cleaner → receptionist at DB level), then swap
--            the type names. Works on all PostgreSQL versions.
--
-- Dependency order matters here:
--   • handle_new_user() has DECLARE normalized_role public.user_role, so it
--     creates a pg_depend entry on the old type.
--   • DROP TYPE will fail with "cannot drop type ... because other objects
--     depend on it" unless we drop the function first.
--   • Dropping handle_new_user() CASCADE also drops the on_auth_user_created
--     trigger on auth.users — we recreate it in PART D.
-- =============================================================================

-- B1. Create the new clean role type.
CREATE TYPE public.user_role_new AS ENUM ('admin', 'manager', 'receptionist');

-- B2. Remove the column default that points to the old type.
--     (PostgreSQL requires this before changing the column type.)
ALTER TABLE public.profiles
  ALTER COLUMN role DROP DEFAULT;

-- B3. Migrate the column in a single pass.
--     cleaner  → receptionist  (legacy accounts are kept, just relabelled)
--     admin    → admin         (unchanged)
--     manager  → manager       (handles any manually-set manager rows)
--     anything else → receptionist (defensive fallback)
ALTER TABLE public.profiles
  ALTER COLUMN role TYPE public.user_role_new
  USING CASE role::text
    WHEN 'admin'   THEN 'admin'::public.user_role_new
    WHEN 'manager' THEN 'manager'::public.user_role_new
    ELSE                'receptionist'::public.user_role_new
  END;

-- B4. Restore the default using the new type.
ALTER TABLE public.profiles
  ALTER COLUMN role SET DEFAULT 'receptionist'::public.user_role_new;

-- B5. Drop functions that reference the old type (clears pg_depend on user_role).
--     CASCADE also removes the on_auth_user_created trigger — recreated in PART D.
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- B6. Now the old type has no remaining dependents; safe to drop.
DROP TYPE public.user_role;

-- B7. Promote the new type to the canonical name.
ALTER TYPE public.user_role_new RENAME TO user_role;


-- =============================================================================
-- PART C : CREATE NEW RLS POLICIES
--
-- Role access matrix:
-- ┌─────────────────┬───────┬─────────┬─────────────┐
-- │ Table / Action  │ ADMIN │ MANAGER │ RECEPTIONIST│
-- ├─────────────────┼───────┼─────────┼─────────────┤
-- │ profiles SELECT │  ✓    │    ✓    │     ✓       │
-- │ profiles UPDATE │  ✓    │    ✗    │     ✗       │
-- │ rooms    SELECT │  ✓    │    ✓    │     ✓       │
-- │ rooms    INSERT │  ✓    │    ✓    │     ✗       │
-- │ rooms    UPDATE │  ✓    │    ✓    │     ✓       │
-- │ rooms    DELETE │  ✓    │    ✗    │     ✗       │
-- │ guests   SELECT │  ✓    │    ✓    │     ✓       │
-- │ guests   INSERT │  ✓    │    ✓    │     ✓       │
-- │ guests   UPDATE │  ✓    │    ✓    │     ✓       │
-- │ guests   DELETE │  ✓    │    ✗    │     ✗       │
-- │ bookings SELECT │  ✓    │    ✓    │     ✓       │
-- │ bookings INSERT │  ✓    │    ✓    │     ✓       │
-- │ bookings UPDATE │  ✓    │    ✓    │     ✓       │
-- │ bookings DELETE │  ✓    │    ✗    │     ✗       │
-- │ settings SELECT │  ✓    │    ✓    │     ✓       │
-- │ settings UPDATE │  ✓    │    ✗    │     ✗       │
-- └─────────────────┴───────┴─────────┴─────────────┘
--
-- Pattern used in USING / WITH CHECK:
--   (SELECT role FROM public.profiles WHERE id = auth.uid())
-- This is a correlated sub-select that Supabase/PostgreSQL evaluates per row.
-- It is safe because profiles is also RLS-protected (authenticated read only).
-- =============================================================================


-- ────────────────────────────────────────────────────────────────────────────
-- C1. PROFILES
-- What it means in plain English:
--   • Every logged-in staff member can see the full profiles list.
--     Needed so the staff page, room assignments, and "created by" displays work.
--   • Only an ADMIN can change any profile (name, role).
--     Non-admin staff cannot assign themselves a higher role.
-- ────────────────────────────────────────────────────────────────────────────

CREATE POLICY "profiles_select_authenticated"
  ON public.profiles FOR SELECT TO authenticated
  USING (true);
-- Simple explanation: "If you are logged in → you can read profiles."

CREATE POLICY "profiles_update_admin_only"
  ON public.profiles FOR UPDATE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );
-- Simple explanation: "Only an ADMIN can change any profile row, including roles.
--   No one can promote themselves — the admin must do it."


-- ────────────────────────────────────────────────────────────────────────────
-- C2. ROOMS
-- What it means in plain English:
--   • Everyone can see rooms — needed for the live room board.
--   • ADMIN and MANAGER can add rooms (they manage inventory).
--   • ADMIN, MANAGER, and RECEPTIONIST can update a room's status.
--   • Only ADMIN can delete a room record permanently.
-- ────────────────────────────────────────────────────────────────────────────

CREATE POLICY "rooms_select_all_staff"
  ON public.rooms FOR SELECT TO authenticated
  USING (true);
-- Simple explanation: "Any logged-in staff member can view the room board."

CREATE POLICY "rooms_insert_admin_manager"
  ON public.rooms FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'manager')
  );
-- Simple explanation: "Only ADMIN or MANAGER can add a new room to the inventory."

CREATE POLICY "rooms_update_operations_staff"
  ON public.rooms FOR UPDATE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'receptionist')
  );
-- Simple explanation: "All operational staff can update room details and status."

CREATE POLICY "rooms_delete_admin_only"
  ON public.rooms FOR DELETE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );
-- Simple explanation: "Deleting a room is permanent and only an ADMIN can do it."


-- ────────────────────────────────────────────────────────────────────────────
-- C3. GUESTS
-- What it means in plain English:
--   • ADMIN, MANAGER, and RECEPTIONIST can read, add, and update guests.
--   • Only ADMIN can permanently delete a guest record.
-- ────────────────────────────────────────────────────────────────────────────

CREATE POLICY "guests_select_operations_staff"
  ON public.guests FOR SELECT TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'receptionist')
  );

CREATE POLICY "guests_insert_operations_staff"
  ON public.guests FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'receptionist')
  );

CREATE POLICY "guests_update_operations_staff"
  ON public.guests FOR UPDATE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'receptionist')
  );

CREATE POLICY "guests_delete_admin_only"
  ON public.guests FOR DELETE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );
-- Simple explanation: "Front desk staff manage guests. Only ADMIN can delete a guest record."


-- ────────────────────────────────────────────────────────────────────────────
-- C4. BOOKINGS
-- What it means in plain English:
--   • All three roles can read, create, and update bookings.
--   • Only ADMIN can delete a booking record.
-- ────────────────────────────────────────────────────────────────────────────

CREATE POLICY "bookings_select_operations_staff"
  ON public.bookings FOR SELECT TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'receptionist')
  );

CREATE POLICY "bookings_insert_operations_staff"
  ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'receptionist')
  );

CREATE POLICY "bookings_update_operations_staff"
  ON public.bookings FOR UPDATE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'receptionist')
  );

CREATE POLICY "bookings_delete_admin_only"
  ON public.bookings FOR DELETE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );
-- Simple explanation: "All staff handle bookings. Only ADMIN can permanently delete one."


-- ────────────────────────────────────────────────────────────────────────────
-- C5. APP_SETTINGS
-- What it means in plain English:
--   • Every logged-in staff member can read hotel settings.
--   • Only ADMIN can change them.
-- ────────────────────────────────────────────────────────────────────────────

CREATE POLICY "app_settings_select_authenticated"
  ON public.app_settings FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "app_settings_update_admin_only"
  ON public.app_settings FOR UPDATE TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );
-- Simple explanation: "Anyone can see the hotel name. Only ADMIN can change it."


-- =============================================================================
-- PART D : RECREATE AUTH TRIGGER AND FUNCTION
-- handle_new_user() was dropped in PART B (step B5) to clear the pg_depend
-- entry on the old enum type. We recreate it here now that user_role has been
-- renamed to the canonical name.
-- Now accepts 'manager' as a valid role; 'cleaner' and any unknown value fall
-- through to 'receptionist'.
-- The on_auth_user_created trigger was also removed by CASCADE; recreated below.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  normalized_role public.user_role;
BEGIN
  normalized_role := CASE lower(COALESCE(NULLIF(new.raw_user_meta_data->>'role', ''), 'receptionist'))
    WHEN 'admin'   THEN 'admin'::public.user_role
    WHEN 'manager' THEN 'manager'::public.user_role
    ELSE                'receptionist'::public.user_role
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

-- Recreate the trigger that fires whenever a new Supabase Auth user signs up.
-- DROP FUNCTION ... CASCADE in PART B removed it; we restore it here.
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- =============================================================================
-- PART E : HARDEN SECURITY DEFINER RPCs
-- These functions bypass RLS because they are SECURITY DEFINER.
-- Adding an explicit role check inside makes them secure regardless of how
-- they are called (direct SQL, PostgREST, or application code).
-- =============================================================================

-- E1. check_in_guest
CREATE OR REPLACE FUNCTION public.check_in_guest(
  p_room_id       BIGINT,
  p_guest_name    TEXT,
  p_guest_contact TEXT,
  p_check_in      DATE,
  p_check_out     DATE
) RETURNS BIGINT AS $$
DECLARE
  caller_role    public.user_role;
  new_guest_id   BIGINT;
  new_booking_id BIGINT;
BEGIN
  -- Role gate: only admin, manager, or receptionist may perform check-ins.
  SELECT role INTO caller_role
  FROM public.profiles
  WHERE id = auth.uid();

  IF caller_role NOT IN ('admin', 'manager', 'receptionist') THEN
    RAISE EXCEPTION 'Access denied: your role (%) cannot perform check-ins', caller_role;
  END IF;

  -- Validate dates before writing anything.
  IF p_check_out <= p_check_in THEN
    RAISE EXCEPTION 'Check-out date must be after check-in date';
  END IF;

  INSERT INTO public.guests (name, contact)
  VALUES (p_guest_name, p_guest_contact)
  RETURNING id INTO new_guest_id;

  INSERT INTO public.bookings (room_id, guest_id, check_in_date, check_out_date, status)
  VALUES (p_room_id, new_guest_id, p_check_in, p_check_out, 'Active')
  RETURNING id INTO new_booking_id;

  UPDATE public.rooms
  SET status = 'Occupied'
  WHERE id = p_room_id;

  RETURN new_booking_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- E2. update_room_status
CREATE OR REPLACE FUNCTION public.update_room_status(
  p_room_id    BIGINT,
  p_new_status public.room_status
) RETURNS VOID AS $$
DECLARE
  caller_role public.user_role;
BEGIN
  SELECT role INTO caller_role
  FROM public.profiles
  WHERE id = auth.uid();

  IF caller_role NOT IN ('admin', 'manager', 'receptionist') THEN
    RAISE EXCEPTION 'Access denied: your role (%) cannot update room status', caller_role;
  END IF;

  UPDATE public.rooms
  SET status = p_new_status
  WHERE id = p_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
