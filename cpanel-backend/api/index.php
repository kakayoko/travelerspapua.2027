<?php
declare(strict_types=1);

/**
 * TravelersPapua — PHP Native REST API Blueprint (/api/v1/*)
 * Compatible with PHP 8.1+ shared hosting (Flaz Cloud cPanel)
 *
 * Security baseline:
 * - PDO prepared statements
 * - password_hash(PASSWORD_ARGON2ID / PASSWORD_BCRYPT)
 * - HttpOnly + Secure + SameSite=Lax sessions
 * - CORS allowlist
 * - MIME & size validation for payment proofs
 * - Atomic transaction locking (SELECT ... FOR UPDATE) for booking quota
 */

$configFile = __DIR__ . '/config.php';
if (!file_exists($configFile)) {
    http_response_code(500);
    echo json_encode(['error' => 'Server not configured. Copy config.example.php to config.php.']);
    exit;
}
$config = require $configFile;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $config['cors']['allowed_origins'], true)) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

session_set_cookie_params([
    'httponly' => true,
    'secure' => true,
    'samesite' => 'Lax',
]);
session_start();

function db(array $cfg): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf(
            'mysql:host=%s;dbname=%s;charset=%s',
            $cfg['host'],
            $cfg['name'],
            $cfg['charset']
        );
        $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $pdo;
}

function respond(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function requireRole(array $roles): array {
    $user = $_SESSION['user'] ?? null;
    if (!$user || !in_array($user['role'], $roles, true)) {
        respond(403, ['message' => 'Akses ditolak / Forbidden']);
    }
    return $user;
}

function generateBookingCode(): string {
    $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $suffix = '';
    for ($i = 0; $i < 6; $i++) {
        $suffix .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return 'TP-' . gmdate('Y') . '-' . $suffix;
}

$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api/v1#', '', $path);
$pdo = db($config['db']);

// ---- PUBLIC ENDPOINTS ----
if ($method === 'GET' && $path === '/destinations') {
    $stmt = $pdo->query('SELECT d.*, r.name AS province_name FROM destinations d JOIN regions r ON r.id = d.region_id ORDER BY d.featured DESC, d.name ASC');
    respond(200, ['data' => $stmt->fetchAll()]);
}

if ($method === 'GET' && $path === '/packages') {
    $stmt = $pdo->query('SELECT * FROM packages WHERE published = 1 AND deleted_at IS NULL ORDER BY featured DESC, created_at DESC');
    respond(200, ['data' => $stmt->fetchAll()]);
}

if ($method === 'GET' && $path === '/operators') {
    $stmt = $pdo->query("SELECT id, name, slug, regions_json, description_id, description_en, status, commission_rate_percent FROM operator_profiles WHERE status = 'approved'");
    respond(200, ['data' => $stmt->fetchAll()]);
}

// ---- AUTH ----
if ($method === 'POST' && $path === '/auth/login') {
    $body = json_decode(file_get_contents('php://input') ?: '{}', true);
    $email = trim((string)($body['email'] ?? ''));
    $pass = (string)($body['password'] ?? '');
    $stmt = $pdo->prepare('SELECT u.*, r.name AS role_name FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE u.email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($pass, $user['password_hash'])) {
        respond(401, ['message' => 'Email atau kata sandi salah']);
    }
    session_regenerate_id(true);
    $_SESSION['user'] = [
        'id' => (int)$user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'role' => $user['role_name'],
    ];
    respond(200, ['user' => $_SESSION['user']]);
}

// ---- ATOMIC BOOKING CREATION ----
if ($method === 'POST' && $path === '/bookings') {
    $user = requireRole(['customer', 'admin', 'super_admin']);
    $body = json_decode(file_get_contents('php://input') ?: '{}', true);
    $scheduleId = (int)($body['scheduleId'] ?? 0);
    $guests = max(1, (int)($body['guests'] ?? 0));

    $pdo->beginTransaction();
    try {
        $sStmt = $pdo->prepare('SELECT s.*, p.price_per_pax, p.service_fee_per_pax, p.discount_per_pax, p.operator_id FROM schedules s JOIN packages p ON p.id = s.package_id WHERE s.id = ? FOR UPDATE');
        $sStmt->execute([$scheduleId]);
        $sched = $sStmt->fetch();
        if (!$sched || $sched['status'] === 'closed') {
            $pdo->rollBack();
            respond(409, ['message' => 'Jadwal tidak tersedia']);
        }
        $remaining = (int)$sched['quota_total'] - (int)$sched['quota_booked'];
        if ($guests > $remaining) {
            $pdo->rollBack();
            respond(409, ['message' => "Kuota tidak mencukupi. Sisa {$remaining} kursi."]);
        }

        $unitPrice = (float)($sched['price_override'] ?? $sched['price_per_pax']);
        $subtotal = $unitPrice * $guests;
        $serviceFee = (float)$sched['service_fee_per_pax'] * $guests;
        $discount = min($subtotal, (float)$sched['discount_per_pax'] * $guests);
        $grandTotal = max(0, $subtotal + $serviceFee - $discount);
        $code = generateBookingCode();
        $expiresAt = gmdate('Y-m-d H:i:s', time() + ($config['payment_deadline_hours'] * 3600));

        $bStmt = $pdo->prepare('INSERT INTO bookings (booking_code, package_id, schedule_id, operator_id, customer_id, guests, notes, subtotal, service_fee_total, discount_total, grand_total, booking_status, payment_status, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "pending_payment", "unpaid", ?)');
        $bStmt->execute([
            $code, $sched['package_id'], $scheduleId, $sched['operator_id'],
            $user['id'], $guests, (string)($body['notes'] ?? ''),
            $subtotal, $serviceFee, $discount, $grandTotal, $expiresAt
        ]);
        $bookingId = (int)$pdo->lastInsertId();

        $newBooked = (int)$sched['quota_booked'] + $guests;
        $nextStatus = $newBooked >= (int)$sched['quota_total'] ? 'full' : (($sched['quota_total'] - $newBooked) <= 3 ? 'almost_full' : 'open');
        $pdo->prepare('UPDATE schedules SET quota_booked = ?, status = ? WHERE id = ?')->execute([$newBooked, $nextStatus, $scheduleId]);

        $commRate = (float)$config['default_commission_rate'];
        $commBase = $subtotal - $discount;
        $commAmount = round($commBase * $commRate / 100, 2);
        $pdo->prepare('INSERT INTO commissions (booking_id, operator_id, base_amount, rate_percent, commission_amount, status) VALUES (?, ?, ?, ?, ?, "pending")')
            ->execute([$bookingId, $sched['operator_id'], $commBase, $commRate, $commAmount]);

        $pdo->prepare('INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, entity_type, entity_ref, detail) VALUES (?, ?, ?, "CREATE_BOOKING", "booking", ?, ?)')
            ->execute([$user['id'], $user['name'], $user['role'], $code, "Booking dibuat untuk {$guests} peserta."]);

        $pdo->commit();
        respond(201, ['code' => $code, 'grandTotal' => $grandTotal]);
    } catch (Throwable $e) {
        $pdo->rollBack();
        respond(500, ['message' => 'Gagal menyimpan booking']);
    }
}

respond(404, ['message' => 'Endpoint not found']);
