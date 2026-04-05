-- 0003_functions.sql
-- Run this third to enable Auth hooks and RPCs.

-- Profile Auto-Creation trigger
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Atomic Check-in RPC
CREATE OR REPLACE FUNCTION check_in_guest(
    p_room_id BIGINT, p_guest_name TEXT, p_guest_contact TEXT, 
    p_check_in DATE, p_check_out DATE
) RETURNS BIGINT AS $$
DECLARE
    new_guest_id BIGINT;
    new_booking_id BIGINT;
BEGIN
    INSERT INTO guests (name, contact) VALUES (p_guest_name, p_guest_contact) RETURNING id INTO new_guest_id;
    INSERT INTO bookings (room_id, guest_id, check_in_date, check_out_date, status)
    VALUES (p_room_id, new_guest_id, p_check_in, p_check_out, 'Active') RETURNING id INTO new_booking_id;
    UPDATE rooms SET status = 'Occupied' WHERE id = p_room_id;
    RETURN new_booking_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Atomic Room Status Update RPC
CREATE OR REPLACE FUNCTION update_room_status(p_room_id BIGINT, p_new_status room_status)
RETURNS VOID AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()) THEN
        UPDATE rooms SET status = p_new_status WHERE id = p_room_id;
    ELSE
        RAISE EXCEPTION 'Not authorized';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
