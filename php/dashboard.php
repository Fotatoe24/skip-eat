<?php
session_start();
include("connection.php");

header('Content-Type: application/json');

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
    "user_type" => "",
    "business_name" => null,
    "total_rows" => 0,
    "total_products" => 0,
    "active_products" => 0,
    "fullname" => "",
    "total_orders" => 0   // ✅ add orders count
];

try {
    // ✅ Step 1: Get user_type first
    $stmt = $conn->prepare("SELECT id, user_type, fullname FROM seller WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $userResult = $stmt->get_result();
    $userData = $userResult->fetch_assoc();
    $stmt->close();

    if (!$userData) {
        echo json_encode([
            "success" => false,
            "message" => "User not found"
        ]);
        exit();
    }

    $userType = $userData['user_type'];
    $fullname = $userData['fullname'];

    $businessName = null;
    if ($userType === "seller") {
        // ✅ Step 2: Fetch business_name from seller table
        $sellerStmt = $conn->prepare("SELECT business_name FROM seller WHERE email = ?");
        $sellerStmt->bind_param("s", $email);
        $sellerStmt->execute();
        $sellerResult = $sellerStmt->get_result();
        if ($row = $sellerResult->fetch_assoc()) {
            $businessName = $row['business_name'];
        }
        $sellerStmt->close();
    }

    // ✅ Step 3: Count products for this seller
    $totalRows = 0;
    $totalActive = 0;
    $totalproducts = 0;

    if ($userType === "seller") {
        $countStmt = $conn->prepare("SELECT COUNT(*) as total FROM order_listing WHERE email = ?");
        $countStmt->bind_param("s", $email);
        $countStmt->execute();
        $countResult = $countStmt->get_result();
        $totalRows = ($countResult && $row = $countResult->fetch_assoc()) ? (int)$row['total'] : 0;
        $countStmt->close();

        $activeStmt = $conn->prepare("SELECT COUNT(*) as active_total FROM order_listing WHERE status = 'active' AND email = ?");
        $activeStmt->bind_param("s", $email);
        $activeStmt->execute();
        $activeResult = $activeStmt->get_result();
        $totalActive = ($activeResult && $row = $activeResult->fetch_assoc()) ? (int)$row['active_total'] : 0;
        $activeStmt->close();

        $totalproducts = $totalRows; // same as active count since you already count them
    }

    // ✅ Step 4: Count orders based on session email (client side)
    $orderCount = 0;
    $orderStmt = $conn->prepare("SELECT COUNT(*) as total_orders FROM orders WHERE business_name = ?");
    $orderStmt->bind_param("s", $businessName);
    $orderStmt->execute();
    $orderResult = $orderStmt->get_result();
    $orderCount = ($orderResult && $row = $orderResult->fetch_assoc()) ? (int)$row['total_orders'] : 0;
    $orderStmt->close();

    $_SESSION['business_name'] = $businessName;

    // ✅ Final Response
    $response = [
        "success" => true,
        "message" => "Dashboard data loaded",
        "user_type" => $userType,
        "business_name" => $businessName,
        "total_rows" => $totalRows,
        "total_products" => $totalproducts,
        "active_products" => $totalActive,
        "fullname" => $fullname,
        "total_orders" => $orderCount  // return here
    ];
} catch (Exception $e) {
    $response["message"] = "Error: " . $e->getMessage();
}

echo json_encode($response);
exit();
