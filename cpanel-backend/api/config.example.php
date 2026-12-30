<?php
// Rename to config.php on your cPanel server (outside public_html if possible)

return [
    'db' => [
        'host' => '127.0.0.1',
        'name' => 'cpaneluser_travelerspapua',
        'user' => 'cpaneluser_tp_admin',
        'pass' => 'CHANGE_ME_STRONG_PASSWORD',
        'charset' => 'utf8mb4',
    ],
    'cors' => [
        'allowed_origins' => [
            'https://domainanda.com',
            'https://www.domainanda.com',
        ],
    ],
    'uploads' => [
        // Store payment proofs OUTSIDE public_html or protected with .htaccess
        'proof_dir' => __DIR__ . '/../private_uploads/proofs',
        'max_bytes' => 5 * 1024 * 1024,
    ],
    'default_commission_rate' => 5.00,
    'payment_deadline_hours' => 24,
];
