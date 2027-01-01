<?php
declare(strict_types=1);

/**
 * TravelersPapua — PHP 8.1+ Native REST API untuk cPanel MySQL (Flaz Cloud)
 *
 * Fitur Utama:
 * - Sinkronisasi otomatis penuh ke MySQL (app_state_snapshots + mirror tabel relasional)
 * - Auto-create tabel inti jika belum tersedia saat request pertama
 * - Autentikasi aman (PDO prepared statements, password_hash/PBKDF2, Bearer token ter-hash, HttpOnly session cookie)
 * - Proteksi CSRF untuk mutasi berbasis cookie & CORS allowlist ketat
 * - Transaksi atomik (SELECT ... FOR UPDATE) untuk booking, bukti transfer, pembatalan, dan update store
 */

$configFile = __DIR__ . '/config.php';
if (!file_exists($configFile)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'ok' => false,
        'error' => 'Server belum dikonfigurasi. Salin config.example.php menjadi config.php dan isi kredensial MySQL cPanel.',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}
$config = require $configFile;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = $config['cors']['allowed_origins'] ?? [];
$isAllowedOrigin = $origin !== '' && in_array($origin, $allowedOrigins, true);
if ($isAllowedOrigin) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Vary: Origin');
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$isCrossOrigin = !empty($config['session']['cross_origin']);
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

$cookieParams = [
    'lifetime' => 0,
    'path' => '/',
    'httponly' => true,
    'secure' => $isHttps,
    'samesite' => $isCrossOrigin ? 'None' : 'Lax',
];
session_set_cookie_params($cookieParams);
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

const STATE_KEY = 'primary_store';
const MAX_PAYLOAD_BYTES = 16 * 1024 * 1024; // 16 MB safety guard

function db(array $cfg): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $port = (int)($cfg['port'] ?? 3306);
        $charset = $cfg['charset'] ?? 'utf8mb4';
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=%s',
            $cfg['host'],
            $port,
            $cfg['name'],
            $charset
        );
        $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $pdo;
}

function ensureSchema(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS app_state_snapshots (
          state_key VARCHAR(64) PRIMARY KEY,
          payload_json LONGTEXT NOT NULL,
          revision INT UNSIGNED NOT NULL DEFAULT 1,
          updated_by VARCHAR(160) NULL,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS auth_tokens (
          id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          user_id BIGINT UNSIGNED NOT NULL,
          user_email VARCHAR(160) NOT NULL,
          user_name VARCHAR(120) NOT NULL,
          user_role VARCHAR(40) NOT NULL,
          operator_id BIGINT UNSIGNED NULL,
          token_hash CHAR(64) NOT NULL UNIQUE,
          expires_at DATETIME NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_auth_tokens_exp (expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS contact_submissions (
          id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(140) NOT NULL,
          email VARCHAR(160) NOT NULL,
          phone VARCHAR(40) NULL,
          subject VARCHAR(220) NOT NULL,
          message TEXT NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    $pdo->exec("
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS settings (
          setting_key VARCHAR(100) PRIMARY KEY,
          setting_value LONGTEXT NOT NULL,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");
}

function respond(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    if (strlen($raw) > MAX_PAYLOAD_BYTES) {
        respond(413, ['ok' => false, 'message' => 'Ukuran data melebihi batas maksimum server.']);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        respond(400, ['ok' => false, 'message' => 'Format JSON tidak valid.']);
    }
    return $decoded;
}

function extractBearerToken(): ?string {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/^Bearer\s+(\S+)$/i', trim($header), $m)) {
        return $m[1];
    }
    return null;
}

function enforceCookieCsrf(array $allowedOrigins): void {
    $hasBearer = extractBearerToken() !== null;
    if ($hasBearer) {
        return; // Bearer token is not automatically attached by browsers
    }
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $host = $_SERVER['HTTP_X_FORWARDED_HOST'] ?? $_SERVER['HTTP_HOST'] ?? '';
    $reqWith = $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '';
    if ($origin !== '') {
        $originHost = parse_url($origin, PHP_URL_HOST) ?: '';
        $serverHost = explode(':', $host)[0];
        if (in_array($origin, $allowedOrigins, true) || ($serverHost !== '' && strcasecmp($originHost, $serverHost) === 0)) {
            return;
        }
        respond(403, ['ok' => false, 'message' => 'Origin tidak diizinkan (CSRF check).']);
    }
    if ($reqWith === '') {
        respond(403, ['ok' => false, 'message' => 'Header verifikasi request diperlukan.']);
    }
}

function sanitizeUser(array $user): array {
    unset($user['passwordHash'], $user['passwordSalt'], $user['password_hash'], $user['password']);
    return $user;
}

function sanitizeOperators(array $operators): array {
    return array_map(static function ($op) {
        if (!is_array($op)) return $op;
        return $op;
    }, $operators);
}

function sanitizeStoreForPublic(array $store): array {
    return [
        'destinations' => $store['destinations'] ?? [],
        'tripCategories' => $store['tripCategories'] ?? [],
        'operators' => sanitizeOperators($store['operators'] ?? []),
        'packages' => $store['packages'] ?? [],
        'articles' => $store['articles'] ?? [],
        'faqs' => $store['faqs'] ?? [],
        'settings' => $store['settings'] ?? [],
    ];
}

function sanitizeStoreForAdmin(array $store): array {
    $safe = $store;
    if (isset($safe['users']) && is_array($safe['users'])) {
        $safe['users'] = array_values(array_map(
            static fn($u) => is_array($u) ? sanitizeUser($u) : $u,
            $safe['users']
        ));
    }
    return $safe;
}

function getAuthenticatedUser(PDO $pdo): ?array {
    $token = extractBearerToken();
    if ($token !== null) {
        $hash = hash('sha256', $token);
        $stmt = $pdo->prepare('
            SELECT user_id, user_email, user_name, user_role, operator_id
            FROM auth_tokens
            WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()
            LIMIT 1
        ');
        $stmt->execute([$hash]);
        $row = $stmt->fetch();
        if ($row) {
            return [
                'id' => (int)$row['user_id'],
                'email' => $row['user_email'],
                'name' => $row['user_name'],
                'role' => $row['user_role'],
                'operatorId' => $row['operator_id'] !== null ? (int)$row['operator_id'] : null,
            ];
        }
        return null;
    }

    $sessionUser = $_SESSION['user'] ?? null;
    return is_array($sessionUser) ? $sessionUser : null;
}

function requireRole(PDO $pdo, array $roles): array {
    $user = getAuthenticatedUser($pdo);
    if (!$user) {
        respond(401, ['ok' => false, 'message' => 'Silakan masuk terlebih dahulu.']);
    }
    if (!in_array($user['role'] ?? '', $roles, true)) {
        respond(403, ['ok' => false, 'message' => 'Akses ditolak untuk peran ini.']);
    }
    return $user;
}

function issueAuthToken(PDO $pdo, array $user, int $ttlHours): string {
    $pdo->prepare('DELETE FROM auth_tokens WHERE expires_at <= UTC_TIMESTAMP()')->execute();
    $raw = bin2hex(random_bytes(32));
    $hash = hash('sha256', $raw);
    $expiresAt = gmdate('Y-m-d H:i:s', time() + max(1, $ttlHours) * 3600);
    $stmt = $pdo->prepare('
        INSERT INTO auth_tokens (user_id, user_email, user_name, user_role, operator_id, token_hash, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ');
    $stmt->execute([
        (int)$user['id'],
        (string)$user['email'],
        (string)$user['name'],
        (string)$user['role'],
        isset($user['operatorId']) ? (int)$user['operatorId'] : null,
        $hash,
        $expiresAt,
    ]);
    return $raw;
}

function loadSnapshotRow(PDO $pdo, bool $forUpdate = false): ?array {
    $sql = 'SELECT payload_json, revision, updated_by, updated_at FROM app_state_snapshots WHERE state_key = ?'
        . ($forUpdate ? ' FOR UPDATE' : '');
    $stmt = $pdo->prepare($sql);
    $stmt->execute([STATE_KEY]);
    $row = $stmt->fetch();
    if (!$row) return null;
    $decoded = json_decode((string)$row['payload_json'], true);
    if (!is_array($decoded)) return null;
    return [
        'store' => $decoded,
        'revision' => (int)$row['revision'],
        'updatedBy' => $row['updated_by'],
        'updatedAt' => $row['updated_at'],
    ];
}

function saveSnapshotRow(PDO $pdo, array $store, string $actor, int $nextRevision): string {
    $json = json_encode($store, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        throw new RuntimeException('Gagal mengkodekan data JSON.');
    }
    $stmt = $pdo->prepare('
        INSERT INTO app_state_snapshots (state_key, payload_json, revision, updated_by, updated_at)
        VALUES (?, ?, ?, ?, UTC_TIMESTAMP())
        ON DUPLICATE KEY UPDATE
          payload_json = VALUES(payload_json),
          revision = VALUES(revision),
          updated_by = VALUES(updated_by),
          updated_at = UTC_TIMESTAMP()
    ');
    $stmt->execute([STATE_KEY, $json, $nextRevision, mb_substr($actor, 0, 160)]);
    return gmdate('c');
}

function mirrorSettingsAndCategories(PDO $pdo, array $store): void {
    // Mirror settings into relational key-value table for easy phpMyAdmin inspection
    if (isset($store['settings']) && is_array($store['settings'])) {
        $stmt = $pdo->prepare('
            INSERT INTO settings (setting_key, setting_value, updated_at)
            VALUES (?, ?, UTC_TIMESTAMP())
            ON DUPLICATE KEY UPDATE
              setting_value = VALUES(setting_value),
              updated_at = UTC_TIMESTAMP()
        ');
        $scalarKeys = [
            'platformName' => 'platform_name',
            'whatsappNumber' => 'whatsapp_number',
            'supportEmail' => 'support_email',
            'address' => 'address',
            'instagramHandle' => 'instagram_handle',
            'paymentDeadlineHours' => 'payment_deadline_hours',
            'defaultCommissionRatePercent' => 'default_commission_rate_percent',
            'usdExchangeRate' => 'usd_exchange_rate',
        ];
        foreach ($scalarKeys as $jsKey => $sqlKey) {
            if (array_key_exists($jsKey, $store['settings'])) {
                $stmt->execute([$sqlKey, (string)$store['settings'][$jsKey]]);
            }
        }
    }

    // Mirror trip categories cleanly
    if (isset($store['tripCategories']) && is_array($store['tripCategories'])) {
        $upsert = $pdo->prepare('
            INSERT INTO trip_categories (id, slug, name_id, name_en, description_id, description_en, icon, image_url, sort_order, is_active, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())
            ON DUPLICATE KEY UPDATE
              slug = VALUES(slug),
              name_id = VALUES(name_id),
              name_en = VALUES(name_en),
              description_id = VALUES(description_id),
              description_en = VALUES(description_en),
              icon = VALUES(icon),
              image_url = VALUES(image_url),
              sort_order = VALUES(sort_order),
              is_active = VALUES(is_active),
              updated_at = UTC_TIMESTAMP()
        ');
        foreach ($store['tripCategories'] as $idx => $cat) {
            if (!is_array($cat) || empty($cat['id']) || empty($cat['slug'])) continue;
            $upsert->execute([
                (int)$cat['id'],
                mb_substr((string)$cat['slug'], 0, 80),
                mb_substr((string)($cat['name']['id'] ?? $cat['slug']), 0, 140),
                mb_substr((string)($cat['name']['en'] ?? $cat['name']['id'] ?? $cat['slug']), 0, 140),
                (string)($cat['description']['id'] ?? ''),
                (string)($cat['description']['en'] ?? ''),
                mb_substr((string)($cat['icon'] ?? 'compass'), 0, 60),
                (string)($cat['imageUrl'] ?? ''),
                isset($cat['order']) ? (int)$cat['order'] : ($idx + 1),
                !isset($cat['active']) || $cat['active'] ? 1 : 0,
            ]);
        }
    }
}

function verifyPbkdf2Sha256(string $password, string $saltHex, string $expectedHashHex): bool {
    if ($password === '' || $saltHex === '' || $expectedHashHex === '') return false;
    $salt = @hex2bin(trim($saltHex));
    if ($salt === false) return false;
    $derived = hash_pbkdf2('sha256', $password, $salt, 100000, 64, false);
    return hash_equals(strtolower($expectedHashHex), strtolower($derived));
}

function generateBookingCode(): string {
    $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $suffix = '';
    for ($i = 0; $i < 6; $i++) {
        $suffix .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return 'TP-' . gmdate('Y') . '-' . $suffix;
}

function mergePreservedUserCredentials(array $incomingUsers, array $existingUsers): array {
    $byId = [];
    $byEmail = [];
    foreach ($existingUsers as $eu) {
        if (!is_array($eu)) continue;
        if (isset($eu['id'])) $byId[(string)$eu['id']] = $eu;
        if (!empty($eu['email'])) $byEmail[strtolower((string)$eu['email'])] = $eu;
    }

    $merged = [];
    foreach ($incomingUsers as $iu) {
        if (!is_array($iu)) continue;
        if (empty($iu['passwordHash']) && empty($iu['passwordSalt'])) {
            $match = $byId[(string)($iu['id'] ?? '')] ?? $byEmail[strtolower((string)($iu['email'] ?? ''))] ?? null;
            if ($match) {
                if (!empty($match['passwordHash'])) $iu['passwordHash'] = $match['passwordHash'];
                if (!empty($match['passwordSalt'])) $iu['passwordSalt'] = $match['passwordSalt'];
            }
        }
        $merged[] = $iu;
    }
    return $merged;
}

try {
    $pdo = db($config['db']);
    ensureSchema($pdo);
} catch (Throwable $e) {
    respond(500, [
        'ok' => false,
        'engine' => 'mysql',
        'message' => 'Koneksi database MySQL cPanel gagal. Periksa host, nama database, user, dan password di config.php.',
    ]);
}

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api/v1#', '', $path);
$path = rtrim((string)$path, '/');
if ($path === '') $path = '/';
$tokenTtl = (int)($config['session']['token_ttl_hours'] ?? 72);

// ---- 1. HEALTH CHECK ----
if ($method === 'GET' && $path === '/health') {
    $snap = loadSnapshotRow($pdo, false);
    respond(200, [
        'ok' => true,
        'engine' => 'mysql',
        'initialized' => $snap !== null,
        'revision' => $snap['revision'] ?? 0,
        'lastUpdatedAt' => $snap['updatedAt'] ?? null,
        'serverTime' => gmdate('c'),
    ]);
}

// ---- 1B. REAL-TIME DELTA SYNC (WEB <-> INSTALLED PWA MOBILE APP) ----
if ($method === 'GET' && $path === '/sync') {
    $since = isset($_GET['since']) ? max(0, (int)$_GET['since']) : 0;
    $snap = loadSnapshotRow($pdo, false);
    if (!$snap) {
        respond(200, [
            'ok' => true,
            'initialized' => false,
            'changed' => false,
            'revision' => 0,
            'serverTime' => gmdate('c'),
        ]);
    }
    $currentRev = (int)($snap['revision'] ?? 0);
    if ($currentRev <= $since) {
        respond(200, [
            'ok' => true,
            'initialized' => true,
            'changed' => false,
            'revision' => $currentRev,
            'updatedAt' => $snap['updatedAt'] ?? null,
            'serverTime' => gmdate('c'),
        ]);
    }
    $user = getAuthenticatedUser($pdo);
    $isAdmin = $user && in_array($user['role'] ?? '', ['admin', 'super_admin'], true);
    respond(200, [
        'ok' => true,
        'initialized' => true,
        'changed' => true,
        'revision' => $currentRev,
        'updatedAt' => $snap['updatedAt'] ?? null,
        'serverTime' => gmdate('c'),
        'data' => $isAdmin
            ? sanitizeStoreForAdmin($snap['store'])
            : sanitizeStoreForPublic($snap['store']),
    ]);
}

// ---- 2. AUTH: CHECK SESSION / FIRST-RUN STATUS ----
if ($method === 'GET' && $path === '/auth/me') {
    $user = getAuthenticatedUser($pdo);
    $snap = loadSnapshotRow($pdo, false);
    $hasSnapshotUsers = !empty($snap['store']['users']);
    $sqlUserCount = 0;
    try {
        $sqlUserCount = (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    } catch (Throwable $e) {
        $sqlUserCount = 0;
    }
    respond(200, [
        'ok' => true,
        'user' => $user,
        'needsAdminSetup' => (!$hasSnapshotUsers && $sqlUserCount === 0),
    ]);
}

// ---- 3. AUTH: ONE-TIME FIRST-RUN ADMIN SETUP ----
if ($method === 'POST' && $path === '/auth/setup-admin') {
    $body = readJsonBody();
    $name = trim((string)($body['name'] ?? 'Super Admin'));
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $username = strtolower(trim((string)($body['username'] ?? 'admin')));
    $password = (string)($body['password'] ?? '');

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
        respond(400, ['ok' => false, 'message' => 'Email valid dan kata sandi minimal 8 karakter diperlukan.']);
    }

    $pdo->beginTransaction();
    try {
        $snap = loadSnapshotRow($pdo, true);
        if (!empty($snap['store']['users'])) {
            $pdo->rollBack();
            respond(409, ['ok' => false, 'message' => 'Akun admin awal sudah dibuat. Silakan login.']);
        }
        $store = $snap['store'] ?? [];
        $salt = bin2hex(random_bytes(16));
        $hash = hash_pbkdf2('sha256', $password, hex2bin($salt), 100000, 64, false);

        $newUser = [
            'id' => 1,
            'username' => $username ?: 'admin',
            'name' => $name ?: 'Super Admin',
            'email' => $email,
            'phone' => '',
            'role' => 'super_admin',
            'avatarInitials' => strtoupper(mb_substr($name ?: 'SA', 0, 2)),
            'createdAt' => gmdate('c'),
            'passwordSalt' => $salt,
            'passwordHash' => $hash,
        ];
        $store['users'] = [$newUser];
        $updatedAt = saveSnapshotRow($pdo, $store, $email, ($snap['revision'] ?? 0) + 1);

        $token = issueAuthToken($pdo, $newUser, $tokenTtl);
        $_SESSION['user'] = sanitizeUser($newUser);
        $pdo->commit();

        respond(201, [
            'ok' => true,
            'user' => sanitizeUser($newUser),
            'token' => $token,
            'updatedAt' => $updatedAt,
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        respond(500, ['ok' => false, 'message' => 'Gagal membuat akun admin awal.']);
    }
}

// ---- 4. AUTH: LOGIN ----
if ($method === 'POST' && $path === '/auth/login') {
    $body = readJsonBody();
    $identifier = strtolower(trim((string)($body['identifier'] ?? $body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');
    if ($identifier === '' || $password === '') {
        respond(400, ['ok' => false, 'message' => 'Username/email dan kata sandi wajib diisi.']);
    }

    $matchedUser = null;

    // A. Check normalized SQL `users` table if present and populated
    try {
        $stmt = $pdo->prepare('
            SELECT u.id, u.name, u.email, u.phone, u.password_hash, r.name AS role_name
            FROM users u
            LEFT JOIN user_roles ur ON ur.user_id = u.id
            LEFT JOIN roles r ON r.id = ur.role_id
            WHERE LOWER(u.email) = ? LIMIT 1
        ');
        $stmt->execute([$identifier]);
        $row = $stmt->fetch();
        if ($row && !empty($row['password_hash']) && password_verify($password, (string)$row['password_hash'])) {
            $matchedUser = [
                'id' => (int)$row['id'],
                'name' => $row['name'],
                'email' => $row['email'],
                'phone' => $row['phone'] ?? '',
                'role' => $row['role_name'] ?: 'customer',
                'avatarInitials' => strtoupper(mb_substr((string)$row['name'], 0, 2)),
                'createdAt' => gmdate('c'),
            ];
        }
    } catch (Throwable $e) {
        // Fallback smoothly to snapshot users
    }

    // B. Check users inside `app_state_snapshots` (supports PBKDF2-SHA256 hashes synced from the app)
    if (!$matchedUser) {
        $snap = loadSnapshotRow($pdo, false);
        $users = $snap['store']['users'] ?? [];
        if (is_array($users)) {
            foreach ($users as $u) {
                if (!is_array($u)) continue;
                $uEmail = strtolower((string)($u['email'] ?? ''));
                $uUsername = strtolower((string)($u['username'] ?? ''));
                if ($identifier !== $uEmail && ($uUsername === '' || $identifier !== $uUsername)) {
                    continue;
                }
                if (
                    !empty($u['passwordSalt']) &&
                    !empty($u['passwordHash']) &&
                    verifyPbkdf2Sha256($password, (string)$u['passwordSalt'], (string)$u['passwordHash'])
                ) {
                    $matchedUser = sanitizeUser($u);
                    break;
                }
                if (!empty($u['password_hash']) && password_verify($password, (string)$u['password_hash'])) {
                    $matchedUser = sanitizeUser($u);
                    break;
                }
            }
        }
    }

    if (!$matchedUser) {
        respond(401, ['ok' => false, 'message' => 'Username/email atau kata sandi tidak sesuai.']);
    }

    session_regenerate_id(true);
    $_SESSION['user'] = $matchedUser;
    $token = issueAuthToken($pdo, $matchedUser, $tokenTtl);

    respond(200, [
        'ok' => true,
        'user' => $matchedUser,
        'token' => $token,
    ]);
}

// ---- 5. AUTH: LOGOUT ----
if ($method === 'POST' && $path === '/auth/logout') {
    $token = extractBearerToken();
    if ($token !== null) {
        $pdo->prepare('DELETE FROM auth_tokens WHERE token_hash = ?')->execute([hash('sha256', $token)]);
    }
    $_SESSION = [];
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
    respond(200, ['ok' => true]);
}

// ---- 6. PUBLIC STORE READ ----
if ($method === 'GET' && $path === '/store') {
    $snap = loadSnapshotRow($pdo, false);
    if (!$snap) {
        respond(200, [
            'ok' => true,
            'initialized' => false,
            'revision' => 0,
            'data' => null,
        ]);
    }
    respond(200, [
        'ok' => true,
        'initialized' => true,
        'revision' => $snap['revision'],
        'updatedAt' => $snap['updatedAt'],
        'data' => sanitizeStoreForPublic($snap['store']),
    ]);
}

// ---- 7. ADMIN FULL STORE READ ----
if ($method === 'GET' && $path === '/store/admin') {
    requireRole($pdo, ['admin', 'super_admin']);
    $snap = loadSnapshotRow($pdo, false);
    if (!$snap) {
        respond(200, [
            'ok' => true,
            'initialized' => false,
            'revision' => 0,
            'data' => null,
        ]);
    }
    respond(200, [
        'ok' => true,
        'initialized' => true,
        'revision' => $snap['revision'],
        'updatedAt' => $snap['updatedAt'],
        'data' => sanitizeStoreForAdmin($snap['store']),
    ]);
}

// ---- 8. FULL AUTOMATIC STORE SAVE (ADMIN / SUPER ADMIN) ----
if ($method === 'PUT' && $path === '/store') {
    enforceCookieCsrf($allowedOrigins);
    $user = requireRole($pdo, ['admin', 'super_admin']);
    $body = readJsonBody();
    $incoming = $body['data'] ?? $body;
    if (!is_array($incoming) || !isset($incoming['packages']) || !isset($incoming['settings'])) {
        respond(400, ['ok' => false, 'message' => 'Struktur data store tidak lengkap.']);
    }

    $pdo->beginTransaction();
    try {
        $existing = loadSnapshotRow($pdo, true);
        if (isset($incoming['users']) && is_array($incoming['users'])) {
            $existingUsers = $existing['store']['users'] ?? [];
            $incoming['users'] = mergePreservedUserCredentials(
                $incoming['users'],
                is_array($existingUsers) ? $existingUsers : []
            );
        } elseif (!empty($existing['store']['users'])) {
            $incoming['users'] = $existing['store']['users'];
        }

        $nextRevision = ($existing['revision'] ?? 0) + 1;
        $updatedAt = saveSnapshotRow($pdo, $incoming, (string)($user['email'] ?? $user['name']), $nextRevision);
        mirrorSettingsAndCategories($pdo, $incoming);

        $pdo->commit();
        respond(200, [
            'ok' => true,
            'revision' => $nextRevision,
            'updatedAt' => $updatedAt,
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        respond(500, ['ok' => false, 'message' => 'Gagal menyimpan perubahan ke MySQL cPanel.']);
    }
}

// ---- 9. PUBLIC CONTACT SUBMISSION ----
if ($method === 'POST' && $path === '/public/contact') {
    $body = readJsonBody();
    $name = trim((string)($body['name'] ?? ''));
    $email = trim((string)($body['email'] ?? ''));
    $phone = trim((string)($body['phone'] ?? ''));
    $subject = trim((string)($body['subject'] ?? ''));
    $message = trim((string)($body['message'] ?? ''));

    if ($name === '' || $email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $message === '') {
        respond(400, ['ok' => false, 'message' => 'Nama, email valid, dan pesan wajib diisi.']);
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('
            INSERT INTO contact_submissions (name, email, phone, subject, message, created_at)
            VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())
        ');
        $stmt->execute([
            mb_substr($name, 0, 140),
            mb_substr($email, 0, 160),
            mb_substr($phone, 0, 40),
            mb_substr($subject ?: 'Pertanyaan Umum', 0, 220),
            mb_substr($message, 0, 5000),
        ]);
        $newId = (int)$pdo->lastInsertId();

        $snap = loadSnapshotRow($pdo, true);
        if ($snap) {
            $store = $snap['store'];
            $entry = [
                'id' => $newId,
                'name' => mb_substr($name, 0, 140),
                'email' => mb_substr($email, 0, 160),
                'phone' => mb_substr($phone, 0, 40),
                'subject' => mb_substr($subject ?: 'Pertanyaan Umum', 0, 220),
                'message' => mb_substr($message, 0, 5000),
                'createdAt' => gmdate('c'),
            ];
            $existingList = is_array($store['contactSubmissions'] ?? null) ? $store['contactSubmissions'] : [];
            array_unshift($existingList, $entry);
            $store['contactSubmissions'] = $existingList;
            saveSnapshotRow($pdo, $store, $email, $snap['revision'] + 1);
        }

        $pdo->commit();
        respond(201, ['ok' => true, 'id' => $newId]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        respond(500, ['ok' => false, 'message' => 'Gagal menyimpan pesan kontak.']);
    }
}

// ---- 10. PUBLIC BOOKING CREATION (ATOMIC QUOTA LOCK) ----
if ($method === 'POST' && ($path === '/public/bookings' || $path === '/bookings')) {
    $body = readJsonBody();
    $packageId = (int)($body['packageId'] ?? 0);
    $scheduleId = (int)($body['scheduleId'] ?? 0);
    $guests = max(1, (int)($body['guests'] ?? 0));
    $customerName = trim((string)($body['customerName'] ?? ''));
    $customerEmail = trim((string)($body['customerEmail'] ?? ''));
    $customerPhone = trim((string)($body['customerPhone'] ?? ''));
    $notes = trim((string)($body['notes'] ?? ''));
    $acceptedTerms = !empty($body['acceptedTerms']);

    if (!$acceptedTerms || $packageId <= 0 || $scheduleId <= 0 || $customerName === '' || !filter_var($customerEmail, FILTER_VALIDATE_EMAIL)) {
        respond(400, ['ok' => false, 'message' => 'Data pemesanan tidak lengkap atau email tidak valid.']);
    }

    $pdo->beginTransaction();
    try {
        $snap = loadSnapshotRow($pdo, true);
        if (!$snap) {
            $pdo->rollBack();
            respond(409, ['ok' => false, 'message' => 'Data paket belum diinisialisasi di MySQL.']);
        }
        $store = $snap['store'];
        $pkgIdx = -1;
        $schedIdx = -1;
        foreach (($store['packages'] ?? []) as $pi => $p) {
            if ((int)($p['id'] ?? 0) === $packageId) {
                $pkgIdx = $pi;
                foreach (($p['schedules'] ?? []) as $si => $s) {
                    if ((int)($s['id'] ?? 0) === $scheduleId) {
                        $schedIdx = $si;
                        break;
                    }
                }
                break;
            }
        }
        if ($pkgIdx === -1 || $schedIdx === -1) {
            $pdo->rollBack();
            respond(404, ['ok' => false, 'message' => 'Paket atau jadwal tidak ditemukan.']);
        }

        $pkg = $store['packages'][$pkgIdx];
        $sched = $pkg['schedules'][$schedIdx];
        $remaining = (int)($sched['quotaTotal'] ?? 0) - (int)($sched['quotaBooked'] ?? 0);
        if (($sched['status'] ?? '') === 'closed' || $guests > $remaining) {
            $pdo->rollBack();
            respond(409, ['ok' => false, 'message' => "Kuota tidak mencukupi. Sisa {$remaining} kursi."]);
        }

        $pricePerPax = (float)($sched['priceOverride'] ?? $pkg['pricePerPax'] ?? 0);
        $subtotal = $pricePerPax * $guests;
        $serviceFee = (float)($pkg['serviceFeePerPax'] ?? 0) * $guests;
        $discount = min($subtotal, (float)($pkg['discountPerPax'] ?? 0) * $guests);
        $grandTotal = max(0, $subtotal + $serviceFee - $discount);

        $now = gmdate('c');
        $deadlineHours = (int)($store['settings']['paymentDeadlineHours'] ?? ($config['payment_deadline_hours'] ?? 24));
        $expiresAt = gmdate('c', time() + $deadlineHours * 3600);
        $existingBookings = is_array($store['bookings'] ?? null) ? $store['bookings'] : [];
        $requestedCode = strtoupper(trim((string)($body['code'] ?? '')));
        $codeTaken = false;
        foreach ($existingBookings as $eb) {
            if (($eb['code'] ?? '') === $requestedCode) {
                $codeTaken = true;
                break;
            }
        }
        $code = (!$codeTaken && preg_match('/^TP-\d{4}-[A-Z0-9]{6}$/', $requestedCode))
            ? $requestedCode
            : generateBookingCode();
        $nextBookingId = 1;
        foreach ($existingBookings as $eb) {
            $nextBookingId = max($nextBookingId, ((int)($eb['id'] ?? 0)) + 1);
        }

        $newBooking = [
            'id' => $nextBookingId,
            'code' => $code,
            'packageId' => $packageId,
            'scheduleId' => $scheduleId,
            'operatorId' => (int)($pkg['operatorId'] ?? 1),
            'customerId' => (int)($body['customerId'] ?? ($nextBookingId + 1000)),
            'customerName' => mb_substr($customerName, 0, 140),
            'customerEmail' => mb_substr($customerEmail, 0, 160),
            'customerPhone' => mb_substr($customerPhone, 0, 40),
            'guests' => $guests,
            'passengers' => [['fullName' => mb_substr($customerName, 0, 140), 'phone' => mb_substr($customerPhone, 0, 40)]],
            'notes' => mb_substr($notes, 0, 2000),
            'subtotal' => $subtotal,
            'serviceFeeTotal' => $serviceFee,
            'discountTotal' => $discount,
            'grandTotal' => $grandTotal,
            'bookingStatus' => 'pending_payment',
            'paymentStatus' => 'unpaid',
            'acceptedTerms' => true,
            'createdAt' => $now,
            'updatedAt' => $now,
            'expiresAt' => $expiresAt,
        ];

        $newBooked = (int)($sched['quotaBooked'] ?? 0) + $guests;
        $quotaTotal = (int)($sched['quotaTotal'] ?? 0);
        $store['packages'][$pkgIdx]['schedules'][$schedIdx]['quotaBooked'] = $newBooked;
        $store['packages'][$pkgIdx]['schedules'][$schedIdx]['status'] =
            $newBooked >= $quotaTotal ? 'full' : (($quotaTotal - $newBooked) <= 3 ? 'almost_full' : 'open');

        array_unshift($existingBookings, $newBooking);
        $store['bookings'] = $existingBookings;

        $auditLogs = is_array($store['auditLogs'] ?? null) ? $store['auditLogs'] : [];
        array_unshift($auditLogs, [
            'id' => count($auditLogs) + 1,
            'actorName' => mb_substr($customerName, 0, 120),
            'actorRole' => 'customer',
            'action' => 'CREATE_BOOKING',
            'entityType' => 'booking',
            'entityRef' => $code,
            'detail' => "Booking dibuat untuk {$guests} peserta via cPanel MySQL.",
            'createdAt' => $now,
        ]);
        $store['auditLogs'] = $auditLogs;

        saveSnapshotRow($pdo, $store, $customerEmail, $snap['revision'] + 1);
        $pdo->commit();

        respond(201, ['ok' => true, 'code' => $code, 'booking' => $newBooking]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        respond(500, ['ok' => false, 'message' => 'Gagal menyimpan pemesanan ke MySQL.']);
    }
}

// ---- 11. PUBLIC PAYMENT PROOF UPLOAD METADATA ----
if ($method === 'POST' && $path === '/public/payment-proof') {
    $body = readJsonBody();
    $code = trim((string)($body['bookingCode'] ?? ''));
    $bankName = trim((string)($body['bankName'] ?? ''));
    $senderName = trim((string)($body['senderName'] ?? ''));
    $transferAmount = (float)($body['transferAmount'] ?? 0);
    $fileName = trim((string)($body['fileName'] ?? 'bukti-transfer'));
    $mimeType = trim((string)($body['mimeType'] ?? 'image/jpeg'));
    $dataUrl = (string)($body['dataUrl'] ?? '');

    if ($code === '' || $senderName === '' || $transferAmount <= 0) {
        respond(400, ['ok' => false, 'message' => 'Data bukti transfer tidak lengkap.']);
    }
    if (!in_array($mimeType, ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'], true)) {
        respond(400, ['ok' => false, 'message' => 'Format bukti transfer harus JPG, PNG, WebP, atau PDF.']);
    }

    $pdo->beginTransaction();
    try {
        $snap = loadSnapshotRow($pdo, true);
        if (!$snap) {
            $pdo->rollBack();
            respond(404, ['ok' => false, 'message' => 'Data booking tidak ditemukan.']);
        }
        $store = $snap['store'];
        $found = false;
        $now = gmdate('c');
        foreach (($store['bookings'] ?? []) as $i => $b) {
            if (($b['code'] ?? '') === $code) {
                $store['bookings'][$i]['bookingStatus'] = 'payment_review';
                $store['bookings'][$i]['paymentStatus'] = 'proof_uploaded';
                $store['bookings'][$i]['updatedAt'] = $now;
                $store['bookings'][$i]['paymentProof'] = [
                    'id' => (int)(microtime(true) * 1000),
                    'bookingCode' => $code,
                    'bankName' => mb_substr($bankName, 0, 100),
                    'senderName' => mb_substr($senderName, 0, 140),
                    'transferAmount' => $transferAmount,
                    'fileName' => mb_substr(basename($fileName), 0, 180),
                    'mimeType' => $mimeType,
                    'fileSize' => strlen($dataUrl),
                    'dataUrl' => mb_substr($dataUrl, 0, 7 * 1024 * 1024),
                    'uploadedAt' => $now,
                ];
                $found = true;
                break;
            }
        }
        if (!$found) {
            $pdo->rollBack();
            respond(404, ['ok' => false, 'message' => 'Kode booking tidak ditemukan.']);
        }

        saveSnapshotRow($pdo, $store, $senderName, $snap['revision'] + 1);
        $pdo->commit();
        respond(200, ['ok' => true, 'bookingCode' => $code]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        respond(500, ['ok' => false, 'message' => 'Gagal menyimpan bukti transfer.']);
    }
}

// ---- 12. PUBLIC CANCELLATION REQUEST ----
if ($method === 'POST' && $path === '/public/cancellation') {
    $body = readJsonBody();
    $code = trim((string)($body['bookingCode'] ?? ''));
    $reason = trim((string)($body['reason'] ?? ''));
    $email = strtolower(trim((string)($body['customerEmail'] ?? '')));

    if ($code === '' || $reason === '') {
        respond(400, ['ok' => false, 'message' => 'Kode booking dan alasan pembatalan wajib diisi.']);
    }

    $pdo->beginTransaction();
    try {
        $snap = loadSnapshotRow($pdo, true);
        if (!$snap) {
            $pdo->rollBack();
            respond(404, ['ok' => false, 'message' => 'Booking tidak ditemukan.']);
        }
        $store = $snap['store'];
        $found = false;
        $now = gmdate('c');
        foreach (($store['bookings'] ?? []) as $i => $b) {
            if (($b['code'] ?? '') === $code) {
                if ($email !== '' && strtolower((string)($b['customerEmail'] ?? '')) !== $email) {
                    $pdo->rollBack();
                    respond(403, ['ok' => false, 'message' => 'Email tidak cocok dengan pemesanan ini.']);
                }
                $store['bookings'][$i]['bookingStatus'] = 'refund_pending';
                $store['bookings'][$i]['updatedAt'] = $now;
                $store['bookings'][$i]['cancellation'] = [
                    'reason' => mb_substr($reason, 0, 1000),
                    'requestedAt' => $now,
                    'refundAmount' => ($b['paymentStatus'] ?? '') === 'approved' ? round((float)$b['grandTotal'] * 0.5) : 0,
                    'status' => 'pending',
                ];
                $found = true;
                break;
            }
        }
        if (!$found) {
            $pdo->rollBack();
            respond(404, ['ok' => false, 'message' => 'Kode booking tidak ditemukan.']);
        }

        saveSnapshotRow($pdo, $store, $email ?: 'customer', $snap['revision'] + 1);
        $pdo->commit();
        respond(200, ['ok' => true, 'bookingCode' => $code]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        respond(500, ['ok' => false, 'message' => 'Gagal mengirim pengajuan pembatalan.']);
    }
}

respond(404, ['ok' => false, 'message' => 'Endpoint API tidak ditemukan.']);
