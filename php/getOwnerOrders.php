<?php
header("Content-Type: application/json");
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

session_start();
include(__DIR__ . "/connection.php");

$response = ["success" => false, "orders" => []];

if (!isset($_SESSION['business_name'])) {
    echo json_encode([
        "success" => false,
        "message" => "Business not found in session"
    ]);
    exit;
}

$businessName = $_SESSION['business_name'];

try {
    // Updated query to include status
    $sql = "SELECT 
                o.order_id,
                o.client_name,
                o.client_email,
                o.product_name,
                o.quantity,
                o.pickup_date,
                o.pickup_time,
                o.created_at,
                o.status,
                o.transaction_id,
                ol.price
            FROM orders o
            LEFT JOIN order_listing ol ON o.product_id = ol.id
            WHERE o.business_name = ?
            ORDER BY o.order_id, o.pickup_date ASC, o.pickup_time ASC";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $businessName);
    $stmt->execute();
    $result = $stmt->get_result();

    $orders = [];
    $currentOrderId = null;
    $currentOrder = null;

    while ($row = $result->fetch_assoc()) {
        if ($row['order_id'] !== $currentOrderId) {
            if ($currentOrder !== null) {
                $orders[] = $currentOrder;
            }

            $currentOrderId = $row['order_id'];
            $currentOrder = [
                'order_id' => $row['order_id'],
                'customer_name' => $row['client_name'],
                'customer_email' => $row['client_email'],
                'items' => [],
                'item_count' => 0,
                'total' => 0,
                'pickup_date' => $row['pickup_date'],
                'pickup_time' => $row['pickup_time'],
                'created_at' => $row['created_at'],
                'status' => $row['status'] ?? 'pending',
                'transaction_id' => $row['transaction_id'] ?? ''
            ];
        }

        $itemTotal = $row['quantity'] * $row['price'];
        $currentOrder['items'][] = $row['product_name'] . ' (x' . $row['quantity'] . ')';
        $currentOrder['item_count'] += 1;
        $currentOrder['total'] += $itemTotal;
    }

    if ($currentOrder !== null) {
        $orders[] = $currentOrder;
    }

    foreach ($orders as &$order) {
        $order['items'] = implode(', ', $order['items']);
    }

    $response["success"] = true;
    $response["orders"] = $orders;
} catch (Exception $e) {
    $response["success"] = false;
    $response["message"] = $e->getMessage();
}

echo json_encode($response);
