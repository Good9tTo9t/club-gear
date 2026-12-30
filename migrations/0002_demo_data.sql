-- Demo data. Also run by the "Reset demo data" button, so it must be safe to run again.
-- Every statement ends with a semicolon at the end of a line. Do not put one inside text.
DELETE FROM reports;
DELETE FROM requests;
DELETE FROM equipment;

-- '!' is never a valid hash, so nobody can sign in to these accounts with a password.
INSERT INTO users (id, username, name, password_hash, role, active, is_demo) VALUES
  (1, 'demo_member', 'Demo Member', '!', 'member', 1, 1),
  (2, 'demo_officer', 'Demo Officer', '!', 'officer', 1, 1),
  (3, 'sample_mia', 'Sample Mia', '!', 'member', 1, 0),
  (4, 'sample_leo', 'Sample Leo', '!', 'member', 1, 0),
  (5, 'sample_nina', 'Sample Nina', '!', 'member', 1, 0),
  (6, 'sample_omar', 'Sample Omar', '!', 'member', 0, 0)
ON CONFLICT (id) DO UPDATE SET role = excluded.role, active = excluded.active;

INSERT INTO equipment (id, name, category, description, location, image_url, quantity) VALUES
  (1, 'Baseball Glove', 'Sports', 'Leather fielding glove for right-handed throwers. Please wipe off the dirt before returning it.', 'Storage room, shelf A1', 'https://images.unsplash.com/photo-1620740528428-59fb523a484a?w=800&q=75&auto=format&fit=crop', 10),
  (2, 'Baseball Bat', 'Sports', 'Lightweight 33-inch bat for batting practice.', 'Storage room, rack A2', 'https://images.unsplash.com/photo-1653681407587-a4add187ba81?w=800&q=75&auto=format&fit=crop', 6),
  (3, 'Basketball', 'Sports', 'Size 7 indoor and outdoor ball. A hand pump is stored on the same shelf.', 'Storage room, shelf A3', 'https://images.unsplash.com/photo-1519861531473-9200262188bf?w=800&q=75&auto=format&fit=crop', 8),
  (4, 'Portable Speaker', 'Audio', 'Bluetooth speaker with about 12 hours of battery life. Comes with a USB-C charging cable.', 'Club office, cabinet B1', 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&q=75&auto=format&fit=crop', 3),
  (5, 'Handheld Microphone', 'Audio', 'Dynamic vocal microphone for talks and performances. XLR cable included.', 'Club office, cabinet B1', 'https://images.unsplash.com/photo-1576269075902-eeadd51fb4cd?w=800&q=75&auto=format&fit=crop', 4),
  (6, 'DSLR Camera', 'Photo & Video', 'Camera body with an 18-55mm lens, one battery and a charger. Bring your own SD card.', 'Club office, locked cabinet', 'https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?w=800&q=75&auto=format&fit=crop', 2),
  (7, 'Camera Tripod', 'Photo & Video', 'Aluminium tripod with a quick-release plate. Extends to 160 cm.', 'Club office, cabinet B2', 'https://images.unsplash.com/photo-1545254000-6c843440c5cd?w=800&q=75&auto=format&fit=crop', 3),
  (8, 'Projector', 'Events', 'Full HD projector with HDMI cable and remote control. Let it cool down before packing.', 'Club office, cabinet B3', 'https://images.unsplash.com/photo-1528395874238-34ebe249b3f2?w=800&q=75&auto=format&fit=crop', 1),
  (9, 'Folding Chair', 'Events', 'Light folding chair for booths and outdoor events.', 'Storage room, back wall', 'https://images.unsplash.com/photo-1784648895926-8da010a15c2c?w=800&q=75&auto=format&fit=crop', 40),
  (10, 'Two-Way Radio', 'Events', 'Handheld radio with belt clip. Charge it overnight before the event.', 'Club office, cabinet B2', 'https://images.unsplash.com/photo-1583790206831-0e6515d14133?w=800&q=75&auto=format&fit=crop', 8),
  (11, 'Camping Tent', 'Outdoor', 'Three-person dome tent with pegs and a rain cover. Dry it fully before returning it.', 'Storage room, shelf C1', 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=800&q=75&auto=format&fit=crop', 4),
  (12, 'First Aid Kit', 'Outdoor', 'Bandages, antiseptic, cold packs and scissors. Tell an officer what you used so we can refill it.', 'Club office, front desk', 'https://images.unsplash.com/photo-1624638760852-8ede1666ab07?w=800&q=75&auto=format&fit=crop', 3);

INSERT INTO requests (user_id, equipment_id, quantity, start_date, end_date, purpose, status, decision_note, returned_at) VALUES
  (3, 1, 4, date('now', '+8 hours', '-12 days'), date('now', '+8 hours', '-9 days'), 'Friendly match', 'returned', '', date('now', '+8 hours', '-9 days')),
  (1, 3, 2, date('now', '+8 hours', '-10 days'), date('now', '+8 hours', '-8 days'), 'Weekend practice', 'returned', '', date('now', '+8 hours', '-8 days')),
  (5, 6, 1, date('now', '+8 hours', '-6 days'), date('now', '+8 hours', '-2 days'), 'Club photo day', 'approved', '', NULL),
  (4, 8, 1, date('now', '+8 hours', '-1 days'), date('now', '+8 hours', '+2 days'), 'Film night', 'approved', '', NULL),
  (1, 5, 2, date('now', '+8 hours', '-1 days'), date('now', '+8 hours', '+3 days'), 'Open mic rehearsal', 'approved', '', NULL),
  (3, 9, 24, date('now', '+8 hours', '+4 days'), date('now', '+8 hours', '+6 days'), 'Recruitment booth', 'approved', '', NULL),
  (4, 11, 4, date('now', '+8 hours', '+5 days'), date('now', '+8 hours', '+8 days'), 'Hiking trip', 'approved', '', NULL),
  (5, 9, 20, date('now', '+8 hours', '+5 days'), date('now', '+8 hours', '+6 days'), 'Outdoor concert', 'pending', '', NULL),
  (1, 7, 1, date('now', '+8 hours', '+2 days'), date('now', '+8 hours', '+4 days'), 'Interview video', 'pending', '', NULL),
  (3, 2, 3, date('now', '+8 hours', '+1 days'), date('now', '+8 hours', '+1 days'), 'Batting practice', 'pending', '', NULL),
  (1, 8, 1, date('now', '+8 hours', '-5 days'), date('now', '+8 hours', '-4 days'), 'Movie screening', 'rejected', 'Already reserved for the general meeting.', NULL);

INSERT INTO reports (user_id, equipment_id, description, status, units_out, resolution_note) VALUES
  (4, 4, 'One speaker does not charge. The light stays off when it is plugged in.', 'in_repair', 1, ''),
  (1, 5, 'The switch on one microphone is loose and cuts out.', 'open', 0, ''),
  (3, 10, 'Belt clip was broken.', 'resolved', 0, 'Replaced the clip.');
