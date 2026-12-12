<?php
header("Content-Type: application/json");
session_start(); // start the session
include(__DIR__ . "/connection.php"); // your DB connection file

// Check if email is set in session
if (!isset($_SESSION['email'])) {
    echo json_encode([
        "success" => false,
        "message" => "No email provided"
    ]);
    exit;
}

$email = $_SESSION['email'];

try {
    $stmt = $conn->prepare("SELECT id, fullname, user_type, contact FROM seller WHERE email = ?");
    $stmt->bind_param("s", $email); // "s" for string
    $stmt->execute();
    $result = $stmt->get_result();

    if ($row = $result->fetch_assoc()) {
        echo json_encode([
            "success" => true,
            "user" => $row
        ]);
    } else {
        echo json_encode([
            "success" => false,
            "message" => "User not found"
        ]);
    }

    $stmt->close();
    $conn->close();
} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "message" => "Error: " . $e->getMessage()
    ]);
}
