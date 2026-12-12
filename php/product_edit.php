<?php
session_start();
include('connection.php');

header('Content-Type: application/json');
error_reporting(E_ALL);
ini_set('display_errors', 1);

$response = ["success" => false, "message" => "Unknown error"];

if (!isset($_SESSION['email'])) {
    echo json_encode(["success" => false, "message" => "User not logged in"]);
    exit();
}

$user_email = $_SESSION['email'];

try {
    if (!isset($_POST['item_id'])) {
        throw new Exception("Product ID is required");
    }

    $productId   = intval($_POST['item_id']);
    $name        = $_POST['item_name'] ?? '';
    $price       = $_POST['price'] ?? 0;
    $description = $_POST['description'] ?? '';
    $category    = $_POST['category'] ?? '';
    $quantity    = $_POST['stock'] ?? 0;
    $imagePath   = null;

    // Check ownership
    $checkStmt = $conn->prepare("SELECT id, image FROM order_listing WHERE id = ? AND email = ?");
    $checkStmt->bind_param("is", $productId, $user_email);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();
    if ($checkResult->num_rows === 0) {
        throw new Exception("Product not found or you don't have permission");
    }
    $productData = $checkResult->fetch_assoc();
    $currentImage = $productData['image'];
    $checkStmt->close();

    // Handle optional image upload
    if (isset($_FILES['image']) && $_FILES['image']['error'] === 0) {
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        $fileType = mime_content_type($_FILES['image']['tmp_name']);
        if (!in_array($fileType, $allowedTypes)) {
            throw new Exception("Invalid image type");
        }

        $targetDir = "../uploads/";
        if (!is_dir($targetDir)) mkdir($targetDir, 0777, true);
        $fileName = uniqid() . "_" . basename($_FILES["image"]["name"]);
        $targetFile = $targetDir . $fileName;

        if (move_uploaded_file($_FILES["image"]["tmp_name"], $targetFile)) {
            $imagePath = "uploads/" . $fileName;
            // Delete old image if different
            if ($currentImage && file_exists("../" . $currentImage) && $currentImage !== $imagePath) {
                unlink("../" . $currentImage);
            }
        } else {
            throw new Exception("Failed to upload image");
        }
    } else {
        $imagePath = $currentImage;
    }

    // Update query
    $stmt = $conn->prepare("UPDATE order_listing SET name = ?, price = ?, description = ?, category = ?, quantity = ?, image = ?
        WHERE id = ? AND email = ?");
    $stmt->bind_param("sissisis", $name, $price, $description, $category, $quantity, $imagePath, $productId, $user_email);

    if (!$stmt->execute()) {
        throw new Exception("DB Error: " . $stmt->error);
    }

    $response = ["success" => true, "message" => "Product updated successfully"];
    $stmt->close();
} catch (Exception $e) {
    $response = ["success" => false, "message" => $e->getMessage()];
}

echo json_encode($response);
exit;
