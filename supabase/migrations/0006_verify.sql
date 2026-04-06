-- =============================================================================
-- FILE  : 0006_verify.sql
-- WHAT  : Verification queries to run AFTER applying 0006_role_and_rls_upgrade.sql.
--         Run these in the Supabase SQL editor (or psql) to confirm the migration
--         succeeded and the access model is correct.
-- =============================================================================


-- =============================================================================
-- CHECK 1 : Enum values
-- Expected : admin, manager, receptionist  (3 rows, no 'cleaner')
-- =============================================================================
SELECT enumlabel AS role_value
FROM pg_enum
WHERE enumtypid = (
  SELECT oid FROM pg_type WHERE typname = 'user_role' AND typnamespace = 'public'::regnamespace
)
ORDER BY enumsortorder;

-- ✓ You should see exactly three rows: admin | manager | receptionist
-- ✗ If 'cleaner' appears, the enum migration did not run correctly.


-- =============================================================================
-- CHECK 2 : User role distribution
-- Expected : zero cleaner accounts; all migrated to receptionist or manager
-- =============================================================================
SELECT
  role,
  COUNT(*) AS user_count
FROM public.profiles
GROUP BY role
ORDER BY role;

-- ✓ The 'cleaner' row should be absent or show 0.
-- ✓ Previous cleaner accounts should now appear under 'receptionist'.


-- =============================================================================
-- CHECK 3 : No orphaned cleaner accounts
-- Expected : 0 rows
-- =============================================================================
SELECT id, name, role
FROM public.profiles
WHERE role::text = 'cleaner';

-- ✓ Must return 0 rows.
-- ✗ If rows appear, run:
--   UPDATE public.profiles SET role = 'receptionist' WHERE role::text = 'cleaner';


-- =============================================================================
-- CHECK 4 : Column default is 'receptionist'
-- Expected : column_default = 'receptionist'
-- =============================================================================
SELECT
  column_name,
  column_default,
  udt_name AS type_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name   = 'profiles'
  AND column_name  = 'role';

-- ✓ column_default should be 'receptionist'::user_role (or similar cast notation)
-- ✓ udt_name should be 'user_role'


-- =============================================================================
-- CHECK 5 : RLS is enabled on all tables
-- Expected : 5 rows, all with rowsecurity = true
-- =============================================================================
SELECT
  relname  AS table_name,
  relrowsecurity AS rls_enabled
FROM pg_class
WHERE relnamespace = 'public'::regnamespace
  AND relname IN ('profiles', 'rooms', 'guests', 'bookings', 'app_settings')
ORDER BY relname;

-- ✓ Every table should show rls_enabled = true


-- =============================================================================
-- CHECK 6 : Active RLS policies (all tables)
-- Expected : 14 policies total, matching the names created in 0006
-- =============================================================================
SELECT
  tablename,
  policyname,
  cmd        AS applies_to_command,
  roles      AS applies_to_roles,
  qual       AS using_expression
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd, policyname;

-- ✓ You should see:
--   profiles    → profiles_select_authenticated, profiles_update_admin_only
--   rooms       → rooms_select_all_staff, rooms_insert_admin_manager,
--                 rooms_update_operations_staff, rooms_delete_admin_only
--   guests      → guests_select_operations_staff, guests_insert_operations_staff,
--                 guests_update_operations_staff, guests_delete_admin_only
--   bookings    → bookings_select_operations_staff, bookings_insert_operations_staff,
--                 bookings_update_operations_staff, bookings_delete_admin_only
--   app_settings→ app_settings_select_authenticated, app_settings_update_admin_only
-- ✗ Legacy policy names from 0002 (e.g. "Enable read for authenticated users",
--   "Admin/Receptionist can manage bookings") should NOT appear.


-- =============================================================================
-- CHECK 7 : handle_new_user trigger exists and is attached
-- Expected : 1 row with function name handle_new_user and event INSERT
-- =============================================================================
SELECT
  trigger_name,
  event_manipulation AS event,
  event_object_table AS on_table,
  action_timing      AS timing
FROM information_schema.triggers
WHERE trigger_schema = 'public'
  AND event_object_table = 'users'
  AND trigger_schema = 'auth'
UNION ALL
SELECT
  trigger_name,
  event_manipulation,
  event_object_table,
  action_timing
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created'
ORDER BY trigger_name;

-- ✓ You should see on_auth_user_created on the auth.users table.


-- =============================================================================
-- CHECK 8 : SECURITY DEFINER functions exist and have correct search_path
-- Expected : 2 rows for check_in_guest and update_room_status
-- =============================================================================
SELECT
  proname           AS function_name,
  prosecdef         AS is_security_definer,
  proconfig         AS config_settings
FROM pg_proc
WHERE pronamespace = 'public'::regnamespace
  AND proname IN ('check_in_guest', 'update_room_status', 'handle_new_user')
ORDER BY proname;

-- ✓ prosecdef should be true for all three.
-- ✓ proconfig should contain 'search_path=public' for all three.


-- =============================================================================
-- CHECK 9 : Smoke test — function body contains role check
-- Verifies the updated function source has the security check inside.
-- Expected : each query returns 1 row
-- =============================================================================
SELECT proname
FROM pg_proc
WHERE pronamespace = 'public'::regnamespace
  AND proname = 'check_in_guest'
  AND prosrc LIKE '%caller_role NOT IN%';

SELECT proname
FROM pg_proc
WHERE pronamespace = 'public'::regnamespace
  AND proname = 'update_room_status'
  AND prosrc LIKE '%caller_role NOT IN%';

-- ✓ Both queries should return 1 row each.
-- ✗ 0 rows means the old function body is still in place.


-- =============================================================================
-- CHECK 10 : Manual access simulation (run as a specific user to verify RLS)
-- Replace <user_uuid> with an actual UUID from auth.users.
-- Run each block separately in the SQL editor.
-- =============================================================================

-- Simulate what an authenticated RECEPTIONIST can access:
-- (Uses set_config to spoof auth.uid — only works in the SQL editor as service_role)

/*
SET LOCAL role TO authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<receptionist_user_uuid>","role":"authenticated"}', true);

-- Should return rows:
SELECT COUNT(*) FROM public.rooms;
SELECT COUNT(*) FROM public.bookings;
SELECT COUNT(*) FROM public.guests;
SELECT COUNT(*) FROM public.profiles;

-- Should return 0 rows (no delete permission):
-- DELETE FROM public.bookings WHERE id = 999999;  -- will raise RLS violation error
*/

-- ✓ All SELECTs above should return the same row counts as a service_role query.
-- ✓ DELETE should raise a policy violation error (0 rows affected, no exception in some configs).


-- =============================================================================
-- SUMMARY QUERY : Quick pass/fail overview
-- Run last; all values should match the expected column.
-- =============================================================================
SELECT 'enum_values_correct'       AS check_name,
       (SELECT COUNT(*) = 3
          AND bool_and(enumlabel IN ('admin', 'manager', 'receptionist'))
        FROM pg_enum
        WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role'
                           AND typnamespace = 'public'::regnamespace)
       ) AS passed

UNION ALL
SELECT 'no_cleaner_users',
       NOT EXISTS (
         SELECT 1 FROM public.profiles WHERE role::text = 'cleaner'
       )

UNION ALL
SELECT 'expected_policy_count',
       (SELECT COUNT(*) = 16
        FROM pg_policies
        WHERE schemaname = 'public'
          AND policyname IN (
            'profiles_select_authenticated',
            'profiles_update_admin_only',
            'rooms_select_all_staff',
            'rooms_insert_admin_manager',
            'rooms_update_operations_staff',
            'rooms_delete_admin_only',
            'guests_select_operations_staff',
            'guests_insert_operations_staff',
            'guests_update_operations_staff',
            'guests_delete_admin_only',
            'bookings_select_operations_staff',
            'bookings_insert_operations_staff',
            'bookings_update_operations_staff',
            'bookings_delete_admin_only',
            'app_settings_select_authenticated',
            'app_settings_update_admin_only'
          )
       )

UNION ALL
SELECT 'rpcs_have_role_check',
       (SELECT COUNT(*) = 2
        FROM pg_proc
        WHERE pronamespace = 'public'::regnamespace
          AND proname IN ('check_in_guest', 'update_room_status')
          AND prosrc LIKE '%caller_role NOT IN%'
       );

-- ✓ All four rows should show passed = true.
