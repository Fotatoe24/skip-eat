<?php
header('Content-Type: application/json');
ini_set('display_errors', 1);
error_reporting(E_ALL);

require_once __DIR__ . "/connection.php";

$response = ["success" => false, "message" => "Unexpected error."];

try {
    if (!isset($conn) || $conn->connect_error) {
        throw new Exception("DB connection failed: " . $conn->connect_error);
    }

    if ($_SERVER["REQUEST_METHOD"] === "POST") {
        $fullname    = trim($_POST['fullname'] ?? '');
        $email       = strtolower(trim($_POST['email'] ?? ''));
        $password    = $_POST['password'] ?? '';
        $conPassword = $_POST['conPassword'] ?? '';
        $role        = strtolower($_POST['role'] ?? '');
        $business    = trim($_POST['business_name'] ?? '');
        $business_id = trim($_POST['business_id'] ?? '');
        $contact     = trim($_POST['contact'] ?? '');

        // Basic validation
        if (!$fullname || !$email || !$password || !$conPassword) {
            $response["message"] = "Please fill in all required fields.";
            echo json_encode($response);
            exit;
        }
        if ($password !== $conPassword) {
            $response["message"] = "Passwords do not match.";
            echo json_encode($response);
            exit;
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $response["message"] = "Invalid email format.";
            echo json_encode($response);
            exit;
        }

        $hashedPass = password_hash($password, PASSWORD_BCRYPT);

        if ($role === "seller") {
            // Check duplicate email
            $check = $conn->prepare("SELECT id FROM seller WHERE email = ?");
            $check->bind_param("s", $email);
            $check->execute();
            $check->store_result();

            if ($check->num_rows > 0) {
                $response["message"] = "Email already registered as seller.";
                echo json_encode($response);
                exit;
            }
            $check->close();

            // Insert seller
            $stmt = $conn->prepare("INSERT INTO seller (fullname, email, password, business_name, business_id, contact, user_type) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->bind_param("sssssss", $fullname, $email, $hashedPass, $business, $business_id, $contact, $role);

            if ($stmt->execute()) {
                $response = ["success" => true, "message" => "Seller signup successful!"];
            } else {
                $response["message"] = "Database error: " . $stmt->error;
            }
            $stmt->close();
        } else {
            // Client (student/staff)
            $check = $conn->prepare("SELECT id FROM seller WHERE email = ?");
            $check->bind_param("s", $email);
            $check->execute();
            $check->store_result();

            if ($check->num_rows > 0) {
                $response["message"] = "Email already registered as client.";
                echo json_encode($response);
                exit;
            }
            $check->close();

            $stmt = $conn->prepare("INSERT INTO seller (fullname, email, password, user_type) VALUES (?, ?, ?, ?)");
            $stmt->bind_param("ssss", $fullname, $email, $hashedPass, $role);

            if ($stmt->execute()) {
                $response = ["success" => true, "message" => "Client signup successful!"];
            } else {
                $response["message"] = "Database error: " . $stmt->error;
            }
            $stmt->close();
        }
    }
    // your signup logic here ...

} catch (Throwable $e) {
    $response["message"] = "Server error: " . $e->getMessage();
}

echo json_encode($response);
exit;
