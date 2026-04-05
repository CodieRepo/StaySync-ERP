-- Supabase Database Seed Script

-- Note: Supabase Auth users must be created through the Auth API or standard signup flow.
-- For local development, manually sign up three users via your application.
-- Then, get their UUIDs from the auth.users table to update their roles here if they default.
-- e.g. UPDATE profiles SET role = 'admin' WHERE id = 'uuid-here';

INSERT INTO rooms (room_number, price_per_night, type, status) VALUES
  ('101', 80.00, 'Single', 'Available'),
  ('102', 120.00, 'Double', 'Dirty'),
  ('103', 85.00, 'Single', 'Available'),
  ('104', 250.00, 'Suite', 'Available')
ON CONFLICT (room_number) DO NOTHING;

INSERT INTO app_settings (id, hotel_name, contact_email) 
VALUES (1, 'StaySync Grand', 'contact@staysync.com')
ON CONFLICT (id) DO NOTHING;
