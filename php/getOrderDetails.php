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
    // Get all orders for this client, grouped by transaction_id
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
            ORDER BY o.created_at DESC, o.transaction_id, o.order_id";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $clientEmail);
    $stmt->execute();
    $result = $stmt->get_result();

    $orders = [];
    $currentTransactionId = null;
    $currentOrder = null;

    while ($row = $result->fetch_assoc()) {
        // Use transaction_id as the primary grouping key
        $groupKey = $row['transaction_id'] ?: $row['order_id'];

        // If this is a new transaction/order group, create a new order
        if ($groupKey !== $currentTransactionId) {
            // Save previous order if exists
            if ($currentOrder !== null) {
                $orders[] = $currentOrder;
            }

            // Start new order group
            $currentTransactionId = $groupKey;
            $currentOrder = [
                'id' => $row['order_id'],
                'order_id' => $row['order_id'],
                'transaction_id' => $row['transaction_id'],
                'client_name' => $row['client_name'],
                'client_email' => $row['client_email'],
                'items' => [],
                'total' => 0,
                'pickup_date' => $row['pickup_date'],
                'pickup_time' => $row['pickup_time'],
                'created_at' => $row['created_at'],
                'status' => $row['status'] ?? 'pending',
                'business_name' => $row['business_name'] ?? '',
                'item_count' => 0,
                'unique_businesses' => [] // Track different businesses in this transaction
            ];
        }

        // Add item to current order
        $item = [
            'name' => $row['product_name'],
            'quantity' => $row['quantity'],
            'price' => $row['price'],
            'item_total' => $row['item_total'],
            'business_name' => $row['business_name']
        ];

        $currentOrder['items'][] = $item;
        $currentOrder['total'] += $row['item_total'];
        $currentOrder['item_count'] += $row['quantity'];

        // Track unique businesses in this transaction
        if ($row['business_name'] && !in_array($row['business_name'], $currentOrder['unique_businesses'])) {
            $currentOrder['unique_businesses'][] = $row['business_name'];
        }

        // Update the order with the latest status and dates (in case they differ)
        $currentOrder['status'] = $row['status'] ?? $currentOrder['status'];
        $currentOrder['pickup_date'] = $row['pickup_date'] ?? $currentOrder['pickup_date'];
        $currentOrder['pickup_time'] = $row['pickup_time'] ?? $currentOrder['pickup_time'];
    }

    // Don't forget the last order
    if ($currentOrder !== null) {
        $orders[] = $currentOrder;
    }

    $response["success"] = true;
    $response["orders"] = $orders;
    $response["debug"]["order_count"] = count($orders);
    $response["debug"]["grouped_by_transaction"] = array_map(function ($order) {
        return [
            'transaction_id' => $order['transaction_id'],
            'order_id' => $order['order_id'],
            'item_count' => $order['item_count'],
            'business_count' => count($order['unique_businesses']),
            'total_amount' => $order['total']
        ];
    }, $orders);
} catch (Exception $e) {
    $response["success"] = false;
    $response["message"] = $e->getMessage();
}

echo json_encode($response);
