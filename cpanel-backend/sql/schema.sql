-- TravelersPapua MySQL 8.0 / MariaDB Schema
-- Siap diimpor melalui phpMyAdmin di cPanel (Flaz Cloud)
-- Semua kolom nominal menggunakan DECIMAL(14,2); waktu disimpan dalam UTC.
-- Aman dijalankan ulang (menggunakan CREATE TABLE IF NOT EXISTS).

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS roles (
  id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE,
  description VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS permissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(40) NULL,
  role ENUM('customer','operator','admin','super_admin') NOT NULL DEFAULT 'customer',
  operator_id BIGINT UNSIGNED NULL,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('active','pending','suspended') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_roles (
  user_id BIGINT UNSIGNED NOT NULL,
  role_id TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  user_email VARCHAR(160) NOT NULL,
  user_name VARCHAR(120) NOT NULL,
  user_role ENUM('customer','operator','admin','super_admin') NOT NULL,
  operator_id BIGINT UNSIGNED NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_auth_tokens_exp (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_profiles (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  city VARCHAR(100) NULL,
  emergency_contact VARCHAR(120) NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS operator_profiles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  contact_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  regions_json JSON NULL,
  description_id TEXT NULL,
  description_en TEXT NULL,
  verification_doc_path VARCHAR(255) NULL,
  status ENUM('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
  commission_rate_percent DECIMAL(5,2) NOT NULL DEFAULT 5.00,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS regions (
  id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  capital VARCHAR(80) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS trip_categories (
  id BIGINT UNSIGNED PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name_id VARCHAR(140) NOT NULL,
  name_en VARCHAR(140) NOT NULL,
  description_id TEXT NULL,
  description_en TEXT NULL,
  icon VARCHAR(60) NULL,
  image_url TEXT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS destinations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  region_id TINYINT UNSIGNED NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  tagline_id VARCHAR(160) NULL,
  tagline_en VARCHAR(160) NULL,
  regency VARCHAR(100) NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'marine',
  price_from DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  description_id TEXT NULL,
  description_en TEXT NULL,
  best_time_id VARCHAR(180) NULL,
  best_time_en VARCHAR(180) NULL,
  latitude DECIMAL(10,7) NOT NULL DEFAULT -0.8761660,
  longitude DECIMAL(10,7) NOT NULL DEFAULT 131.2558290,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (region_id) REFERENCES regions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS destination_media (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  destination_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(80) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS packages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  destination_id BIGINT UNSIGNED NOT NULL,
  operator_id BIGINT UNSIGNED NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  trip_type ENUM(
    'group_tours',
    'underwater_tours',
    'culture_tours',
    'trekking_tours',
    'wildlife_nature_tours'
  ) NOT NULL DEFAULT 'group_tours',
  title_id VARCHAR(200) NOT NULL,
  title_en VARCHAR(200) NOT NULL,
  summary_id TEXT NULL,
  summary_en TEXT NULL,
  duration_days TINYINT UNSIGNED NOT NULL,
  duration_nights TINYINT UNSIGNED NOT NULL,
  price_per_pax DECIMAL(14,2) NOT NULL,
  price_usd_override DECIMAL(14,2) NULL,
  service_fee_per_pax DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  discount_per_pax DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  min_guests SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  max_guests SMALLINT UNSIGNED NOT NULL DEFAULT 12,
  meeting_point_id VARCHAR(255) NULL,
  meeting_point_en VARCHAR(255) NULL,
  cancellation_policy_id TEXT NULL,
  cancellation_policy_en TEXT NULL,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  published TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  INDEX idx_pkg_filter (trip_type, published, destination_id),
  FOREIGN KEY (destination_id) REFERENCES destinations(id),
  FOREIGN KEY (operator_id) REFERENCES operator_profiles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS package_media (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(80) NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS package_itineraries (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT UNSIGNED NOT NULL,
  day_number TINYINT UNSIGNED NOT NULL,
  title_id VARCHAR(200) NOT NULL,
  title_en VARCHAR(200) NULL,
  description_id TEXT NULL,
  description_en TEXT NULL,
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS package_inclusions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT UNSIGNED NOT NULL,
  label_id VARCHAR(255) NOT NULL,
  label_en VARCHAR(255) NULL,
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS package_exclusions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT UNSIGNED NOT NULL,
  label_id VARCHAR(255) NOT NULL,
  label_en VARCHAR(255) NULL,
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedules (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT UNSIGNED NOT NULL,
  departure_date DATE NOT NULL,
  return_date DATE NOT NULL,
  price_override DECIMAL(14,2) NULL,
  quota_total SMALLINT UNSIGNED NOT NULL,
  quota_booked SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('open','almost_full','full','closed') NOT NULL DEFAULT 'open',
  INDEX idx_schedule_date (departure_date, status),
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(32) NOT NULL UNIQUE,
  package_id BIGINT UNSIGNED NOT NULL,
  schedule_id BIGINT UNSIGNED NOT NULL,
  operator_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  customer_name VARCHAR(160) NULL,
  customer_email VARCHAR(160) NULL,
  customer_phone VARCHAR(40) NULL,
  guests SMALLINT UNSIGNED NOT NULL,
  notes TEXT NULL,
  subtotal DECIMAL(14,2) NOT NULL,
  service_fee_total DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  discount_total DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  grand_total DECIMAL(14,2) NOT NULL,
  booking_status ENUM(
    'draft','pending_payment','payment_review','confirmed','in_progress',
    'completed','cancelled','rejected','refund_pending','refunded'
  ) NOT NULL DEFAULT 'pending_payment',
  payment_status ENUM(
    'unpaid','proof_uploaded','under_review','approved','rejected',
    'refund_pending','refunded'
  ) NOT NULL DEFAULT 'unpaid',
  expires_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_booking_lookup (booking_status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS booking_passengers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  id_number VARCHAR(64) NULL,
  phone VARCHAR(40) NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  bank_name VARCHAR(100) NULL,
  sender_name VARCHAR(140) NULL,
  transfer_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  status ENUM('unpaid','proof_uploaded','under_review','approved','rejected','refund_pending','refunded') NOT NULL DEFAULT 'unpaid',
  review_note TEXT NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_proofs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  payment_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(80) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS commissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL UNIQUE,
  operator_id BIGINT UNSIGNED NOT NULL,
  base_amount DECIMAL(14,2) NOT NULL,
  rate_percent DECIMAL(5,2) NOT NULL DEFAULT 5.00,
  commission_amount DECIMAL(14,2) NOT NULL,
  status ENUM('pending','approved','payable','paid','reversed') NOT NULL DEFAULT 'pending',
  note TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS commission_payouts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  operator_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  reference_no VARCHAR(80) NULL,
  paid_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS articles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(180) NOT NULL UNIQUE,
  title_id VARCHAR(220) NOT NULL,
  title_en VARCHAR(220) NULL,
  excerpt_id TEXT NULL,
  excerpt_en TEXT NULL,
  content_id MEDIUMTEXT NULL,
  content_en MEDIUMTEXT NULL,
  published_at DATE NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS article_media (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  article_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS faqs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id VARCHAR(80) NOT NULL,
  question_id VARCHAR(255) NOT NULL,
  answer_id TEXT NOT NULL,
  question_en VARCHAR(255) NULL,
  answer_en TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_submissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NULL,
  subject VARCHAR(220) NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  body TEXT NOT NULL,
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_id BIGINT UNSIGNED NULL,
  actor_name VARCHAR(120) NOT NULL,
  actor_role VARCHAR(40) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_ref VARCHAR(120) NOT NULL,
  detail TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_entity (entity_type, entity_ref)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel snapshot utama untuk sinkronisasi otomatis penuh (100% lossless)
-- Semua perubahan CMS, paket tours, harga IDR/USD, jadwal, booking, user, artikel, FAQ, dan pengaturan
-- otomatis disimpan atomik ke tabel ini setiap ada perubahan.
CREATE TABLE IF NOT EXISTS app_state_snapshots (
  state_key VARCHAR(64) PRIMARY KEY,
  payload_json LONGTEXT NOT NULL,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  updated_by VARCHAR(160) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed awal roles, 6 provinsi Papua, kurs USD default, dan kategori tour utama
INSERT IGNORE INTO roles (name, description) VALUES
  ('customer', 'Wisatawan / Pelanggan'),
  ('operator', 'Operator / Agen Lokal'),
  ('admin', 'Administrator Platform'),
  ('super_admin', 'Super Administrator');

INSERT IGNORE INTO regions (slug, name, capital) VALUES
  ('papua-barat-daya', 'Papua Barat Daya', 'Sorong'),
  ('papua-barat', 'Papua Barat', 'Manokwari'),
  ('papua', 'Papua', 'Jayapura'),
  ('papua-tengah', 'Papua Tengah', 'Nabire'),
  ('papua-pegunungan', 'Papua Pegunungan', 'Wamena'),
  ('papua-selatan', 'Papua Selatan', 'Merauke');

INSERT IGNORE INTO settings (setting_key, setting_value) VALUES
  ('platform_name', 'TravelersPapua'),
  ('usd_exchange_rate', '16000'),
  ('default_commission_rate_percent', '5'),
  ('payment_deadline_hours', '24');

INSERT IGNORE INTO trip_categories (id, slug, name_id, name_en, description_id, description_en, icon, sort_order, is_active) VALUES
  (1, 'group_tours', 'Group Tours', 'Group Tours', 'Perjalanan bersama dalam grup kecil menjelajahi pulau & destinasi unggulan Papua Barat Daya.', 'Small-group journeys exploring the signature islands and highlights of Southwest Papua.', 'users', 1, 1),
  (2, 'underwater_tours', 'Underwater Tours', 'Underwater Tours', 'Snorkeling & diving di terumbu karang terbaik Raja Ampat bersama pemandu bersertifikat.', 'Snorkeling and diving across Raja Ampat reefs with certified local guides.', 'waves', 2, 1),
  (3, 'culture_tours', 'Culture Tours', 'Culture Tours', 'Kunjungan desa adat, tradisi lokal, dan seni masyarakat asli Papua.', 'Authentic village visits, living traditions, and indigenous Papuan arts.', 'compass', 3, 1),
  (4, 'trekking_tours', 'Trekking Tours', 'Trekking Tours', 'Pendakian bukit, hutan tropis, dan rute alam tersembunyi di Papua Barat Daya.', 'Scenic ridge hikes, rainforest trails, and hidden viewpoints across Southwest Papua.', 'mountain', 4, 1),
  (5, 'wildlife_nature_tours', 'Wildlife / Nature Tours', 'Wildlife / Nature Tours', 'Pengamatan Cenderawasih, ekowisata hutan mangrove, dan keindahan alam liar Papua.', 'Bird-of-paradise watching, mangrove eco-trips, and wild Papuan nature.', 'bird', 5, 1);
