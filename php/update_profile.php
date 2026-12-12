
<?php
session_start();
header('Content-Type: application/json');
include('connection.php');

// Debug: Log that we reached this script
error_log("Update profile script accessed");

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "message" => "User not logged in"]);
    exit();
}

$response = ["success" => false, "message" => "An error occurred"];

try {
    // Get the raw POST data
    $input = json_decode(file_get_contents('php://input'), true);

    // Debug: Log the received data
    error_log("Received data: " . print_r($input, true));

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        $response["message"] = "Invalid request method";
        echo json_encode($response);
        exit();
    }

    $user_id = $_SESSION['user_id'];
    $fullname = trim($input['fullname'] ?? '');

    if (empty($fullname)) {
        $response["message"] = "Full name is required";
        echo json_encode($response);
        exit();
    }

    // Debug: Log the query we're about to execute
    error_log("Updating user $user_id with name: $fullname");

    // Simple update query - let's try different column names
    $sql = "UPDATE seller SET fullname = ? WHERE id = ?";
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        // If fullname column doesn't exist, try name column
        if (strpos($conn->error, "fullname") !== false) {
            $sql = "UPDATE seller SET name = ? WHERE id = ?";
            $stmt = $conn->prepare($sql);
            error_log("Trying with 'name' column instead");
        }

        if (!$stmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }
    }

    $stmt->bind_param("si", $fullname, $user_id);

    if ($stmt->execute()) {
        $_SESSION['fullname'] = $fullname;
        $names = explode(" ", $fullname);
        $_SESSION['first_name'] = $names[0];

        $response["success"] = true;
        $response["message"] = "Profile updated successfully";
        error_log("Profile updated successfully");
    } else {
        $response["message"] = "Failed to update profile: " . $stmt->error;
        error_log("Update failed: " . $stmt->error);
    }

    $stmt->close();
} catch (Exception $e) {
    $response["message"] = "Server error: " . $e->getMessage();
    error_log("Exception: " . $e->getMessage());
}

echo json_encode($response);
exit();
