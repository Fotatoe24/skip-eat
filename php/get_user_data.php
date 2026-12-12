
<?php
session_start();
include("connection.php");

header('Content-Type: application/json');

// Check if user is logged in
if (!isset($_SESSION['email'])) {
    echo json_encode([
        "success" => false,
        "message" => "User not logged in"
    ]);
    exit();
}

$email = $_SESSION['email'];
$response = [
    "success" => false,
    "message" => "",
    "fullname" => "",
    "email" => $email,
    "member_since" => ""
];

try {
    // First, let's check what columns exist in the seller table
    $checkTableSql = "SHOW COLUMNS FROM seller";
    $tableResult = $conn->query($checkTableSql);

    $columns = [];
    if ($tableResult) {
        while ($row = $tableResult->fetch_assoc()) {
            $columns[] = $row['Field'];
        }
    }

    // Determine the correct column name for email
    $emailColumn = 'email';
    if (!in_array('email', $columns)) {
        // Try common alternatives
        if (in_array('Email', $columns)) {
            $emailColumn = 'Email';
        } elseif (in_array('user_email', $columns)) {
            $emailColumn = 'user_email';
        } else {
            throw new Exception("Email column not found in seller table");
        }
    }

    // Fetch user details using the correct column name
    $sql = "SELECT fullname, created_at FROM seller WHERE $emailColumn = ?";
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception("Prepare failed: " . $conn->error);
    }

    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result && $row = $result->fetch_assoc()) {
        $response["success"] = true;
        $response["fullname"] = $row['fullname'];
        $response["member_since"] = $row['created_at'];
        $response["message"] = "User data retrieved successfully";
    } else {
        $response["message"] = "User not found in database";
    }

    $stmt->close();
} catch (Exception $e) {
    $response["message"] = "Error: " . $e->getMessage();
}

// Close connection
$conn->close();

// Output the response
echo json_encode($response);
exit();
