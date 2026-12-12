<?php
$host = "localhost";
$user = "root";
$pass = "";
$db   = "skipeatdb";
$charset = "utf8mb4";

// Create connection
$conn = new mysqli($host, $user, $pass, $db);

// Check connection
if ($conn->connect_error) {
    header('Content-Type: application/json');
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed: " . $conn->connect_error
    ]);
    exit;
}

// Set charset to UTF-8
if (!$conn->set_charset("utf8mb4")) {
    header('Content-Type: application/json');
    echo json_encode([
        "success" => false,
        "message" => "Error setting charset: " . $conn->error
    ]);
    exit;
}
