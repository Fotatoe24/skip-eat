<?php
// Ensure no output before headers
if (ob_get_level()) ob_clean();

// Set JSON header first
header('Content-Type: application/json');

// Initialize response
$response = ["locked" => false, "lockout_seconds" => 0, "error" => null];

try {
    include("connection.php");

    if (isset($_GET['email'])) {
        $email = trim($_GET['email']);

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $response["error"] = "Invalid email format";
            echo json_encode($response);
            exit;
        }

        // Check if user is currently locked out
        $lockout_check_sql = "SELECT TIMESTAMPDIFF(SECOND, NOW(), lockout_until) as remaining_seconds FROM login_attempts WHERE email = ? AND lockout_until > NOW() ORDER BY attempt_time DESC LIMIT 1";
        $lockout_stmt = $conn->prepare($lockout_check_sql);

        if ($lockout_stmt = $conn->prepare($lockout_check_sql)) {
            $lockout_stmt->bind_param("s", $email);
            $lockout_stmt->execute();
            $lockout_result = $lockout_stmt->get_result();

            if ($lockout_result->num_rows > 0) {
                $lockout_row = $lockout_result->fetch_assoc();
                $time_remaining = $lockout_row['remaining_seconds'];

                if ($time_remaining > 0) {
                    $response["locked"] = true;
                    $response["lockout_seconds"] = $time_remaining;
                }
            }
            $lockout_stmt->close();
        } else {
            $response["error"] = "Database query preparation failed";
        }
    } else {
        $response["error"] = "Email parameter is required";
    }

    $conn->close();
} catch (Exception $e) {
    $response["error"] = "Server error: " . $e->getMessage();
}

// Output the JSON response
echo json_encode($response);
exit;
