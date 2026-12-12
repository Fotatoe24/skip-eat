<?php
include(__DIR__ . '/connection.php'); // DB connection

if (isset($_POST['id']) && isset($_POST['active'])) {

    $id = intval($_POST['id']); // ensure int
    $active = ($_POST['active'] === "active") ? "active" : "offline"; // normalize

    $stmt = $conn->prepare("UPDATE order_listing SET status = ? WHERE id = ?");
    $stmt->bind_param("si", $active, $id);

    if ($stmt->execute()) {
        echo json_encode(["success" => true, "id" => $id, "status" => $active]);
    } else {
        echo json_encode(["success" => false, "message" => $stmt->error]);
    }

    $stmt->close();
    $conn->close();
} else {
    echo json_encode(["success" => false, "message" => "Invalid request"]);
}
