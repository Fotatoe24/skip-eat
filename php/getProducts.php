<?php
header('Content-Type: application/json');
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

include(__DIR__ . '/connection.php');

$response = ["success" => false, "products" => []];

if (!$conn) {
    echo json_encode(["success" => false, "message" => "Database connection failed"]);
    exit;
}

try {
    $sql = "SELECT id, name, description, price, image, category, quantity, business_name FROM order_listing WHERE status = 'active'";
    $result = $conn->query($sql);

    if ($result && $result->num_rows > 0) {
        $products = [];
        while ($row = $result->fetch_assoc()) {
            $products[] = [
                "id" => (int)$row["id"],
                "name" => $row["name"],
                "description" => $row["description"] ?? "",
                "price" => (float)$row["price"],
                "image" => $row["image"] ?? "default.png",
                "category" => $row["category"] ?? "others",
                "quantity" => (int)$row["quantity"],
                "business" => $row["business_name"]
            ];
        }
        $response["success"] = true;
        $response["products"] = $products;
    } else {
        $response["message"] = "No products found.";
    }
} catch (Exception $e) {
    $response["message"] = "Error: " . $e->getMessage();
}

echo json_encode($response);
