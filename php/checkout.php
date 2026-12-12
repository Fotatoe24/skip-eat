<?php
session_start();
header("Content-Type: application/json");

function respond($success, $message = "", $extra = [])
{
    echo json_encode(array_merge(["success" => $success, "message" => $message], $extra));
    exit;
}

error_reporting(E_ALL);
ini_set("display_errors", 0);

include("connection.php");

if (!isset($_SESSION['email']) || !isset($_SESSION['fullname'])) {
    respond(false, "User not logged in");
}

$email = $_SESSION['email'];
$fullName = $_SESSION['fullname'];

$data = json_decode(file_get_contents("php://input"), true);
$order = $data["order"] ?? [];

$cart = $order['items'] ?? [];

if (!$order || empty($order["items"])) {
    respond(false, "Order is empty");
}

// Generate custom transaction ID
$transactionId = $order["transactionId"] ?? generateCustomTransactionId();
$orderID = $order["orderID"] ?? uniqid("ORD");
$paymentMethod = $order["paymentMethod"] ?? "cash";

// Function to generate custom transaction ID
function generateCustomTransactionId()
{
    $prefix = "TXN";
    $timestamp = time();
    $random = mt_rand(1000, 9999);
    return $prefix . $timestamp . $random;
}

try {
    $conn->begin_transaction();

    foreach ($order["items"] as $item) {
        $productId = (int)$item["id"];
        $quantity = (int)$item["quantity"];
        $pickupDate = $item["pickupDate"];
        $pickupTime = $item["pickupTime"];
        $businessName = $item["business"];

        // Update inventory
        $stmt = $conn->prepare("UPDATE order_listing SET quantity = quantity - ? WHERE id = ? AND quantity >= ?");
        $stmt->bind_param("iii", $quantity, $productId, $quantity);
        $stmt->execute();

        if ($stmt->affected_rows === 0) {
            throw new Exception("Insufficient stock for product ID $productId");
        }
        $stmt->close();

        // Insert into orders - FIXED: Added missing closing parenthesis
        $stmt = $conn->prepare("INSERT INTO orders 
            (order_id, product_id, product_name, business_name, quantity, pickup_date, pickup_time, client_email, client_name, payment_method, transaction_id, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')");
        $stmt->bind_param(
            "sississssss",
            $orderID,
            $productId,
            $item["name"],
            $businessName,
            $quantity,
            $pickupDate,
            $pickupTime,
            $email,
            $fullName,
            $paymentMethod,
            $transactionId
        );
        $stmt->execute();
        $stmt->close();
    }

    $conn->commit();
    respond(true, "Order placed successfully", [
        "orderID" => $orderID,
        "transactionId" => $transactionId
    ]);
} catch (Exception $e) {
    $conn->rollback();
    respond(false, $e->getMessage());
}
