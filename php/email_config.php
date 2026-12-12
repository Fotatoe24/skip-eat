<?php
// email_config.php
// Gmail SMTP configuration

define('SMTP_HOST', 'smtp.gmail.com');
define('SMTP_USER', 'integrio.business@gmail.com');  // ✅ your Gmail
require_once __DIR__ . '/config/secrets.php';  // defines SMTP_PASS
define('SMTP_SECURE', 'tls');
define('SMTP_PORT', 587);
define('FROM_EMAIL', 'integrio.business@gmail.com');
define('FROM_NAME', 'Property Management System');

// Email verification settings
define('VERIFICATION_EXPIRE_HOURS', 24);

// Base URL for verification links
$protocol = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? "https" : "http";
$host = $_SERVER['HTTP_HOST'];
$script_path = dirname($_SERVER['SCRIPT_NAME']);
$base_url = $protocol . "://" . $host . $script_path;
$base_url = str_replace('/php', '', $base_url); // Adjust if your files are inside /php
define('BASE_URL', $base_url);
