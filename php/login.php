<?php
error_reporting(E_ALL);
ini_set('display_errors', 0); // No HTML output
ini_set('log_errors', 1);     // But log errors to file

// Start session
session_start();

// Set JSON header
header('Content-Type: application/json');
// Initialize response
$response = ["success" => false, "message" => "An error occurred"];

try {
    require '../php/connection.php';

    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        $response["message"] = "Invalid request method.";
        echo json_encode($response);
        exit;
    }

    $email = $_POST['email'] ?? '';
    $password = $_POST['password'] ?? '';

    $email = filter_var(trim($_POST['email'] ?? ''), FILTER_SANITIZE_EMAIL);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $response["message"] = "Invalid email format.";
        echo json_encode($response);
        exit;
    }

    if (empty($email) || empty($password)) {
        $response["message"] = "Email and password are required.";
        echo json_encode($response);
        exit;
    }

    // Use prepared statement to prevent SQL injection
    $stmt = $conn->prepare("SELECT id, password, fullname, login_attempts, lockout_until, is_verified, user_type, business_name FROM seller WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        $response["message"] = "No account found with that email.";
        echo json_encode($response);
        exit;
    }

    $row = $result->fetch_assoc();
    $stmt->close();

    if ($row['user_type'] === 'seller') {
    }

    // Check if email is verified
    if (!$row['is_verified']) {
        $response["message"] = "Please verify your email address before logging in.";
        $response["needs_verification"] = true;
        $response["email"] = $email;
        echo json_encode($response);
        exit;
    }

    // Check if account is locked
    if ($row['lockout_until'] && strtotime($row['lockout_until']) > time()) {
        $remaining_seconds = strtotime($row['lockout_until']) - time();
        $remaining_minutes = ceil($remaining_seconds / 60);

        echo json_encode([
            "success" => false,
            "message" => "Account locked. Try again in $remaining_minutes minutes.",
            "locked" => true,
            "remaining_seconds" => $remaining_seconds,
            "email" => $email
        ]);
        exit;
    }

    // Reset lockout if expired
    if ($row['lockout_until'] && strtotime($row['lockout_until']) <= time()) {
        $resetStmt = $conn->prepare("UPDATE seller SET login_attempts = 0, lockout_until = NULL WHERE email = ?");
        $resetStmt->bind_param("s", $email);
        $resetStmt->execute();
        $resetStmt->close();
        $row['login_attempts'] = 0;
    }

    // Verify hashed password
    if (password_verify($password, $row['password'])) {
        // Reset login attempts on successful login
        $resetStmt = $conn->prepare("UPDATE seller SET login_attempts = 0, lockout_until = NULL WHERE email = ?");
        $resetStmt->bind_param("s", $email);
        $resetStmt->execute();
        $resetStmt->close();

        // Start session and set session variables
        session_start();
        $_SESSION['user_id'] = $row['id'];
        $_SESSION['email'] = $email;
        $fullName = $row['fullname'];
        $firstName = explode(" ", trim($fullName))[0];
        $_SESSION['first_name'] = $firstName;
        $_SESSION['fullname'] = $fullName;
        $_SESSION['business_name'] = $row['business_name'];

        $_SESSION['user_type'] = $row['user_type'];

        $response["success"] = true;
        $response["message"] = "Login successful!";
        $response["dashboard"] = ($row['user_type'] === "seller")
            ? "dashboard.html"
            : "clientDashboard.html";
    } else {
        // Handle failed login attempt
        $new_attempts = $row['login_attempts'] + 1;
        $max_attempts = 3;
        $locked = false;
        $remaining_seconds = 0;

        if ($new_attempts >= $max_attempts) {
            // Lock account for 15 minutes
            $lockout_time = date('Y-m-d H:i:s', time() + (15 * 60));
            $updateStmt = $conn->prepare("UPDATE seller SET login_attempts = ?, lockout_until = ? WHERE email = ?");
            $updateStmt->bind_param("iss", $new_attempts, $lockout_time, $email);
            $response["message"] = "Too many failed attempts. Account locked for 15 minutes.";
            $response["locked"] = true;
            $response["remaining_seconds"] = 15 * 60;
        } else {
            // Just increment attempts
            $updateStmt = $conn->prepare("UPDATE seller SET login_attempts = ? WHERE email = ?");
            $updateStmt->bind_param("is", $new_attempts, $email);
            $remaining_attempts = $max_attempts - $new_attempts;
            $response["message"] = "Invalid password. $remaining_attempts attempts remaining.";
            $response["locked"] = false;
        }

        $updateStmt->execute();
        $updateStmt->close();
    }

    $conn->close();
} catch (Exception $e) {
    $response["message"] = "Server error: " . $e->getMessage();
}


// Clear any accidental output
ob_end_clean();

// Output the JSON response
echo json_encode($response);
exit;
