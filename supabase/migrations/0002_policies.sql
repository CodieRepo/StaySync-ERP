-- 0002_policies.sql
-- Run this second to enable RLS and constraints.

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read for authenticated users" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable read for authenticated users" ON rooms FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable read for authenticated users" ON app_settings FOR SELECT TO authenticated USING (true);

-- Admins and Receptionists can update rooms fully 
CREATE POLICY "Admins and Receptionists can update rooms fully" ON rooms
FOR UPDATE TO authenticated
USING ( (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'receptionist') );

-- Prevent Cleaners from viewing sensitive booking details
CREATE POLICY "Prevent cleaners from viewing bookings" ON bookings FOR SELECT TO authenticated 
USING ( (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'receptionist') );

CREATE POLICY "Admin/Receptionist can manage bookings" ON bookings FOR ALL TO authenticated 
USING ( (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'receptionist') );

CREATE POLICY "Admin/Receptionist can manage guests" ON guests FOR ALL TO authenticated 
USING ( (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'receptionist') );
