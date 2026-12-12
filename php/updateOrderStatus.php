<?php
header("Content-Type: application/json");
session_start();
include(__DIR__ . "/connection.php");

$response = ["success" => false, "message" => ""];

if (!isset($_SESSION['email']) && !isset($_SESSION['business_name'])) {
    $response["message"] = "Authentication required";
    echo json_encode($response);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);
$orderId = $data['order_id'] ?? '';
$newStatus = $data['status'] ?? '';
$notes = $data['notes'] ?? '';

if (empty($orderId) || empty($newStatus)) {
    $response["message"] = "Order ID and status are required";
    echo json_encode($response);
    exit;
}

try {
    // Determine user type
    $isOwner = isset($_SESSION['business_name']) && !empty($_SESSION['business_name']);
    $isClient = isset($_SESSION['email']);

    if ($isOwner) {
        // OWNER LOGIC
        $businessName = $_SESSION['business_name'];

        // Owners can set any status
        $validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];
        if (!in_array($newStatus, $validStatuses)) {
            $response["message"] = "Invalid status";
            echo json_encode($response);
            exit;
        }

        // Check if order belongs to this business
        $checkStmt = $conn->prepare("SELECT order_id, status FROM orders WHERE order_id = ? AND business_name = ? LIMIT 1");
        $checkStmt->bind_param("is", $orderId, $businessName);
        $checkStmt->execute();
        $checkResult = $checkStmt->get_result();

        if ($checkResult->num_rows === 0) {
            $response["message"] = "Order not found or you don't have permission";
            echo json_encode($response);
            exit;
        }

        $orderData = $checkResult->fetch_assoc();
        $checkStmt->close();

        // Update order status for owner
        $stmt = $conn->prepare("UPDATE orders SET status = ?, notes = CONCAT(IFNULL(notes, ''), ?) WHERE order_id = ? AND business_name = ?");
        $ownerNote = "\n[Owner Update: " . date('Y-m-d H:i:s') . "] Status changed to: " . $newStatus . ($notes ? " - " . $notes : "");
        $stmt->bind_param("ssis", $newStatus, $ownerNote, $orderId, $businessName);
    } else if ($isClient) {
        // CLIENT LOGIC
        $clientEmail = $_SESSION['email'];

        // Clients can only perform specific actions
        $allowedClientActions = ['cancelled', 'completed'];
        if (!in_array($newStatus, $allowedClientActions)) {
            $response["message"] = "You can only cancel orders or mark them as picked up";
            echo json_encode($response);
            exit;
        }

        // Check if order belongs to this client
        $checkStmt = $conn->prepare("SELECT order_id, status FROM orders WHERE order_id = ? AND client_email = ? LIMIT 1");
        $checkStmt->bind_param("is", $orderId, $clientEmail);
        $checkStmt->execute();
        $checkResult = $checkStmt->get_result();

        if ($checkResult->num_rows === 0) {
            $response["message"] = "Order not found or you don't have permission";
            echo json_encode($response);
            exit;
        }

        $orderData = $checkResult->fetch_assoc();
        $currentStatus = $orderData['status'];
        $checkStmt->close();

        // Additional validation for client actions
        if ($newStatus === 'cancelled') {
            // Clients can only cancel pending or confirmed orders
            if (!in_array($currentStatus, ['pending', 'confirmed'])) {
                $response["message"] = "You can only cancel orders that are pending or confirmed. Current status: " . $currentStatus;
                echo json_encode($response);
                exit;
            }
        }

        if ($newStatus === 'completed') {
            // Clients can only mark ready orders as completed
            if ($currentStatus !== 'ready') {
                $response["message"] = "You can only mark ready orders as picked up. Current status: " . $currentStatus;
                echo json_encode($response);
                exit;
            }
        }

        // Update order status for client
        $stmt = $conn->prepare("UPDATE orders SET status = ?, notes = CONCAT(IFNULL(notes, ''), ?) WHERE order_id = ? AND client_email = ?");
        $clientNote = "\n[Client Update: " . date('Y-m-d H:i:s') . "] " .
            ($newStatus === 'cancelled' ? "Order cancelled by customer" : "Order marked as picked up by customer") .
            ($notes ? " - " . $notes : "");
        $stmt->bind_param("ssis", $newStatus, $clientNote, $orderId, $clientEmail);
    } else {
        $response["message"] = "Invalid user session";
        echo json_encode($response);
        exit;
    }

    // Execute the update
    $stmt->execute();

    if ($stmt->affected_rows > 0) {
        $response["success"] = true;

        if ($isOwner) {
            $response["message"] = "Order status updated successfully";
        } else {
            if ($newStatus === 'cancelled') {
                $response["message"] = "Order cancelled successfully";
                // Restore product quantities when cancelled by client
                restoreProductQuantities($orderId, $conn);
            } else {
                $response["message"] = "Order marked as picked up successfully";
            }
        }
    } else {
        $response["message"] = "No orders updated. Please try again.";
    }

    $stmt->close();
} catch (Exception $e) {
    $response["message"] = "Error: " . $e->getMessage();
}

echo json_encode($response);

/**
 * Restore product quantities when an order is cancelled
 */
function restoreProductQuantities($orderId, $conn)
{
    try {
        // Get all products and quantities from the cancelled order
        $stmt = $conn->prepare("
            SELECT product_id, quantity 
            FROM orders 
            WHERE order_id = ? AND status = 'cancelled'
        ");
        $stmt->bind_param("i", $orderId);
        $stmt->execute();
        $result = $stmt->get_result();

        while ($row = $result->fetch_assoc()) {
            // Restore the quantity for each product
            $restoreStmt = $conn->prepare("
                UPDATE order_listing 
                SET quantity = quantity + ? 
                WHERE id = ?
            ");
            $restoreStmt->bind_param("ii", $row['quantity'], $row['product_id']);
            $restoreStmt->execute();
            $restoreStmt->close();
        }

        $stmt->close();
    } catch (Exception $e) {
        error_log("Error restoring product quantities for order $orderId: " . $e->getMessage());
    }
}
