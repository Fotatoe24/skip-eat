<?php
session_start();
include("connection.php");
header('Content-Type: application/json');
require_once __DIR__ . '/../vendor/autoload.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

include("email_config.php");

$response = ["success" => false, "message" => "An error occurred."];

if ($_SERVER["REQUEST_METHOD"] === "POST" && isset($_POST['email'])) {
    $email = trim($_POST['email']);

    // Check if user exists and is not verified
    $sql = "SELECT id, fullname, verification_token FROM users WHERE email = ? AND is_verified = 0";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $user = $result->fetch_assoc();

        // Generate new token if none exists
        if (empty($user['verification_token'])) {
            $new_token = bin2hex(random_bytes(32));
            $update_sql = "UPDATE users SET verification_token = ?, token_created_at = NOW() WHERE id = ?";
            $update_stmt = $conn->prepare($update_sql);
            $update_stmt->bind_param("si", $new_token, $user['id']);
            $update_stmt->execute();
            $update_stmt->close();
            $user['verification_token'] = $new_token;
        }

        // Send verification email
        $mail = new PHPMailer(true);

        try {
            $mail->isSMTP();
            $mail->Host       = SMTP_HOST;
            $mail->SMTPAuth   = true;
            $mail->Username   = SMTP_USER;
            $mail->Password   = SMTP_PASS;
            $mail->SMTPSecure = SMTP_SECURE;
            $mail->Port       = SMTP_PORT;

            $mail->setFrom(FROM_EMAIL, FROM_NAME);
            $mail->addAddress($email, $user['fullname']);

            $mail->isHTML(true);
            $mail->Subject = 'Verify Your Email Address - Property Management System';

            $verification_url = BASE_URL . '/php/verify_email.php?token=' . $user['verification_token'];

            $mail->Body = "
                <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;'>
                    <h2 style='color: #333;'>Verify Your Email Address</h2>
                    <p>Hello " . htmlspecialchars($user['fullname']) . ",</p>
                    <p>Please verify your email address to activate your account.</p>
                    <div style='text-align: center; margin: 30px 0;'>
                        <a href='$verification_url' style='background-color: #4CAF50; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;'>Verify My Email Address</a>
                    </div>
                    <p>If the button doesn't work, copy and paste this URL in your browser:</p>
                    <p style='word-break: break-all; background-color: #f5f5f5; padding: 10px; border-radius: 4px;'>$verification_url</p>
                    <p>This link will expire in " . VERIFICATION_EXPIRE_HOURS . " hours.</p>
                </div>
            ";

            $mail->AltBody = "Please verify your email by clicking this link: " . $verification_url;

            if ($mail->send()) {
                $response["success"] = true;
                $response["message"] = "Verification email sent! Please check your inbox.";
            } else {
                $response["message"] = "Verification email could not be sent. Please try again later.";
            }
        } catch (Exception $e) {
            $response["message"] = "Verification email could not be sent. Error: " . $mail->ErrorInfo;
        }
    } else {
        $response["message"] = "No unverified account found with that email.";
    }
    $stmt->close();
} else {
    $response["message"] = "Invalid request.";
}

header('Content-Type: application/json; charset=utf-8');
echo json_encode($response);
exit;
