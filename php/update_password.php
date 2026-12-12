<?php
session_start();
header('Content-Type: application/json');
include(__DIR__ . '/connection.php');

if (!isset($_SESSION['email'])) {
    echo json_encode(["success" => false, "message" => "User not logged in"]);
    exit();
}

$response = ["success" => false, "message" => "An error occurred"];

try {
    $input = json_decode(file_get_contents('php://input'), true);

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        $response["message"] = "Invalid request method";
        echo json_encode($response);
        exit();
    }

    $email = $_SESSION['email'];
    $currentPassword = $input['current_password'] ?? '';
    $newPassword = $input['new_password'] ?? '';
    $confirmPassword = $input['confirm_password'] ?? '';

    // Validate inputs
    if (empty($currentPassword) || empty($newPassword) || empty($confirmPassword)) {
        $response["message"] = "All password fields are required";
        echo json_encode($response);
        exit();
    }

    if ($newPassword !== $confirmPassword) {
        $response["message"] = "New passwords do not match";
        echo json_encode($response);
        exit();
    }

    if (strlen($newPassword) < 8) {
        $response["message"] = "New password must be at least 8 characters long";
        echo json_encode($response);
        exit();
    }

    // Get current password hash
    $sql = "SELECT password FROM seller WHERE email = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        $response["message"] = "User not found";
        $stmt->close();
        echo json_encode($response);
        exit();
    }

    $user = $result->fetch_assoc();
    $stmt->close();

    // Verify current password
    if (!password_verify($currentPassword, $user['password'])) {
        $response["message"] = "Current password is incorrect";
        echo json_encode($response);
        exit();
    }

    // Update password
    $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
    $updateSql = "UPDATE seller SET password = ? WHERE email = ?";
    $updateStmt = $conn->prepare($updateSql);
    $updateStmt->bind_param("ss", $hashedPassword, $email);

    if ($updateStmt->execute()) {
        $response["success"] = true;
        $response["message"] = "Password updated successfully";
    } else {
        $response["message"] = "Failed to update password: " . $updateStmt->error;
    }

    $updateStmt->close();
} catch (Exception $e) {
    $response["message"] = "Server error: " . $e->getMessage();
}

echo json_encode($response);
exit();
