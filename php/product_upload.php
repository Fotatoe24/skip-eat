<?php
session_start();
header('Content-Type: application/json');
include('connection.php');
include('sync.php');



$response = [
    "success" => false,
    "message" => "",
    "inserted" => 0,
    "errors" => []
];

if (!isset($_SESSION['email'])) {
    $response["message"] = "User not logged in";
    echo json_encode($response);
    exit();
}

try {
    $name        = $_POST['item_name'] ?? '';
    $business_name = $_SESSION['business_name'] ?? '';
    $price     = $_POST['price'] ?? '';
    $description = $_POST['description'] ?? '';
    $category  = $_POST['category'] ?? '';
    $imagePath   = null;
    $email = $_SESSION['email']; // Use the logged-in user's email
    $quantity = $_POST['stock'];


    // Handle file upload (optional)
    if (isset($_FILES['image']) && $_FILES['image']['error'] === 0) {
        $targetDir = "../uploads/";
        if (!is_dir($targetDir)) mkdir($targetDir, 0777, true);

        // Sanitize property name for filename
        $sanitizedName = preg_replace("/[^a-zA-Z0-9]/", "_", $name);
        $sanitizedName = substr($sanitizedName, 0, 50); // Limit length

        // Get file extension
        $fileExtension = strtolower(pathinfo($_FILES["image"]["name"], PATHINFO_EXTENSION));

        // Validate file type
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        $fileType = mime_content_type($_FILES['image']['tmp_name']);

        if (!in_array($fileType, $allowedTypes)) {
            throw new Exception("Only JPEG, PNG, GIF and WebP images are allowed");
        }

        // Create filename: propertyname_timestamp.extension
        $fileName = $sanitizedName . '_' . time() . '.' . $fileExtension;
        $targetFile = $targetDir . $fileName;

        if (move_uploaded_file($_FILES["image"]["tmp_name"], $targetFile)) {
            $imagePath = "uploads/" . $fileName;
        } else {
            throw new Exception("Failed to upload image");
        }
    }

    // Insert property
    $status = "active";
    $stmt = $conn->prepare("INSERT INTO order_listing (name, price, description, image, category, status, email, quantity, business_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("sisssssis", $name, $price, $description, $imagePath, $category, $status, $email, $quantit, $business_name);
    if (!$stmt->execute()) {
        throw new Exception("DB Error: " . $stmt->error);
    }
    $stmt->close();

    // Sync events immediately
    //$result = syncActiveProducts($conn); // use the function from sync.php
    //$response["success"] = true;
    //$response["message"] = "Property uploaded & synced successfully";
    //$response["inserted"] = $result['inserted'];
    //$response["errors"] = $result['errors'];
} catch (Exception $e) {
    $response["message"] = $e->getMessage();
}

$conn->close();
echo json_encode($response);
