<?php
session_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

include(__DIR__ . '/connection.php');

header('Content-Type: application/json');

// Initialize response
$response = ["success" => false, "message" => "", "properties" => []];

if (!isset($_SESSION['email'])) {
    $response["message"] = "User not logged in";
    echo json_encode($response);
    exit();
}

$email = $_SESSION['email'];

try {
    $stmt = $conn->prepare("SELECT * FROM order_listing WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $response['order_listing'][] = [
                "id"          => $row['id'],
                "name"        => $row['name'],
                "price"     => $row['price'],
                "description" => $row['description'],
                "image"       => $row['image'] ? $row['image'] : null,
                "active"      => ($row['status'] == "active"),
                "category"      => $row['category'], // Add this line
                "stock"      => $row['quantity'] // Add this line
            ];
        }

        $response['success'] = true;
        $response['message'] = "Products fetched successfully";
    } else {
        $response['message'] = "Database error: " . $conn->error;
    }

    $stmt->close();
} catch (Exception $e) {
    $response['message'] = "Error: " . $e->getMessage();
}

$conn->close();
echo json_encode($response);
exit;
