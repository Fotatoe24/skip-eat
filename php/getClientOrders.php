<?php
header("Content-Type: application/json");
session_start();
include(__DIR__ . "/connection.php");

$response = ["success" => false, "orders" => []];

if (!isset($_SESSION['email'])) {
    echo json_encode([
        "success" => false,
        "message" => "User not logged in. Session email: " . ($_SESSION['email'] ?? 'not set')
    ]);
    exit;
}

$clientEmail = $_SESSION['email'];
$response['debug'] = ["session_email" => $clientEmail];

try {
    // Get all orders for this client, grouped by order_id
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
                o.business_name,
                ol.price,
                (o.quantity * ol.price) as item_total
            FROM orders o
            LEFT JOIN order_listing ol ON o.product_id = ol.id
            WHERE o.client_email = ?
            ORDER BY o.created_at DESC, o.order_id";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $clientEmail);
    $stmt->execute();
    $result = $stmt->get_result();

    $orders = [];
    $currentOrderId = null;
    $currentOrder = null;

    while ($row = $result->fetch_assoc()) {
        // If this is a new order ID, create a new order group
        if ($row['order_id'] !== $currentOrderId) {
            // Save previous order if exists
            if ($currentOrder !== null) {
                $orders[] = $currentOrder;
            }

            // Start new order
            $currentOrderId = $row['order_id'];
            $currentOrder = [
                'id' => $row['order_id'], // Use the actual order_id from database
                'order_id' => $row['order_id'],
                'client_name' => $row['client_name'],
                'client_email' => $row['client_email'],
                'items' => [],
                'total' => 0,
                'pickup_date' => $row['pickup_date'],
                'pickup_time' => $row['pickup_time'],
                'created_at' => $row['created_at'],
                'status' => $row['status'] ?? 'pending',
                'transaction_id' => $row['transaction_id'] ?? '',
                'business_name' => $row['business_name'] ?? '',
                'item_count' => 0
            ];
        }

        // Add item to current order
        $item = [
            'name' => $row['product_name'],
            'quantity' => $row['quantity'],
            'price' => $row['price'],
            'item_total' => $row['item_total']
        ];

        $currentOrder['items'][] = $item;
        $currentOrder['total'] += $row['item_total'];
        $currentOrder['item_count'] += $row['quantity'];
    }

    // Don't forget the last order
    if ($currentOrder !== null) {
        $orders[] = $currentOrder;
    }

    $response["success"] = true;
    $response["orders"] = $orders;
    $response["debug"]["order_count"] = count($orders);
    $response["debug"]["order_ids"] = array_map(function ($order) {
        return $order['id'];
    }, $orders);
} catch (Exception $e) {
    $response["success"] = false;
    $response["message"] = $e->getMessage();
}

echo json_encode($response);
