<?php
// Salin file ini menjadi config.php di server cPanel Anda (idealnya di luar public_html atau dilindungi .htaccess).
// Jangan pernah memasukkan password database ke kode frontend atau repository publik.

return [
    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'name' => 'cpaneluser_travelerspapua',
        'user' => 'cpaneluser_tp_admin',
        'pass' => 'CHANGE_ME_STRONG_PASSWORD',
        'charset' => 'utf8mb4',
    ],
    'cors' => [
        // Cantumkan domain frontend resmi Anda (jangan gunakan '*' saat autentikasi aktif)
        'allowed_origins' => [
            'https://domainanda.com',
            'https://www.domainanda.com',
        ],
    ],
    'session' => [
        // Ubah ke true hanya jika frontend & API berada di domain berbeda
        'cross_origin' => false,
        'token_ttl_hours' => 72,
    ],
    'uploads' => [
        // Simpan bukti transfer DI LUAR public_html agar tidak dapat diakses publik
        'proof_dir' => __DIR__ . '/../private_uploads/proofs',
        'max_bytes' => 5 * 1024 * 1024,
    ],
    'default_commission_rate' => 5.00,
    'payment_deadline_hours' => 24,
];
