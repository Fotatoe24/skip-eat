<?php
header("Content-Type: application/json");
include(__DIR__ . '/connection.php');

// Get the ID from POST data
$input = json_decode(file_get_contents('php://input'), true);
$product_id = isset($_POST['id']) ? intval($_POST['id']) : 0;



if (!$product_id) {
    echo json_encode(["success" => false, "message" => "Missing property ID"]);
    exit;
}

// 1. Fetch image path
$imagePath = null;
$getImage = $conn->prepare("SELECT image FROM order_listing WHERE id = ?");
$getImage->bind_param("i", $product_id);
$getImage->execute();
$getImage->bind_result($imagePath);
$getImage->fetch();
$getImage->close();

// 2. Delete related events
$deleteEvents = $conn->prepare("DELETE FROM reserved_orders WHERE id = ?");
$deleteEvents->bind_param("i", $product_id);
$deleteEvents->execute();
$deleteEvents->close();

// 3. Delete the property
$sql = "DELETE FROM order_listing WHERE id = ?";
$stmt = $conn->prepare($sql);

if (!$stmt) {
    echo json_encode(["success" => false, "message" => $conn->error]);
    exit;
}

$stmt->bind_param("i", $product_id);

if ($stmt->execute()) {
    // 4. Remove image file from server if exists
    if ($imagePath && file_exists(__DIR__ . '/../' . $imagePath)) {
        unlink(__DIR__ . '/../' . $imagePath);
    }

    echo json_encode(["success" => true, "deleted_id" => $product_id]);
} else {
    echo json_encode(["success" => false, "message" => $stmt->error]);
}

$stmt->close();
$conn->close();
