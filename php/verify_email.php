<?php
session_start();
include("connection.php");
include("email_config.php");

// Include PHPMailer at the top of the file
require '../vendor/autoload.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

$response = ["success" => false, "message" => "Invalid verification link."];

if (isset($_GET['token'])) {
    $token = $_GET['token'];

    // Check if token exists and is not expired
    $sql = "SELECT id, email, fullname, token_created_at FROM users WHERE verification_token = ? AND is_verified = 0";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $token);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $user = $result->fetch_assoc();

        // Check if token is expired (24 hours)
        $token_created = strtotime($user['token_created_at']);
        $current_time = time();
        $time_diff = $current_time - $token_created;
        $expire_seconds = VERIFICATION_EXPIRE_HOURS * 60 * 60;

        if ($time_diff < $expire_seconds) {
            // Verify the user
            $update_sql = "UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?";
            $update_stmt = $conn->prepare($update_sql);
            $update_stmt->bind_param("i", $user['id']);

            if ($update_stmt->execute()) {
                $response["success"] = true;
                $response["message"] = "Email verified successfully! You can now login.";
            } else {
                $response["message"] = "Error verifying email: " . $conn->error;
            }
            $update_stmt->close();
        } else {
            // Generate new token and resend verification email
            $new_token = bin2hex(random_bytes(32));
            $update_sql = "UPDATE users SET verification_token = ?, token_created_at = NOW() WHERE id = ?";
            $update_stmt = $conn->prepare($update_sql);
            $update_stmt->bind_param("si", $new_token, $user['id']);

            if ($update_stmt->execute()) {
                // Resend verification email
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
                    $mail->addAddress($user['email'], $user['fullname']);

                    $mail->isHTML(true);
                    $mail->Subject = 'New Verification Link - Property Management System';

                    $verification_url = BASE_URL . '/php/verify_email.php?token=' . $new_token;

                    $mail->Body = "
                        <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;'>
                            <h2 style='color: #333;'>Verification Link Expired</h2>
                            <p>Hello " . htmlspecialchars($user['fullname']) . ",</p>
                            <p>Your previous verification link has expired. Here's a new one:</p>F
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
                        $response["message"] = "Verification link expired. A new link has been sent to your email.";
                    } else {
                        $response["message"] = "Verification link expired. Failed to send new verification email.";
                    }
                } catch (Exception $e) {
                    $response["message"] = "Verification link expired. Failed to send new verification email.";
                }
            } else {
                $response["message"] = "Error updating verification token: " . $conn->error;
            }
            $update_stmt->close();
        }
    }
    $stmt->close();
}

// Display result to user
echo "<!DOCTYPE html>
<html>
<head>
    <title>Email Verification</title>
    <style>
        * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: linear-gradient(120deg, #1e3a5f, #4a90e2);
    padding-top: 30px;
    opacity: 1;
}
       .container {
    width: 380px;
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
    padding: 30px;
    position: relative;
    text-align: center;
}
            
.conLogo {
    display: flex;
    flex-direction: column;
    align-items: center;
}
    img {
    width: 400px;
    position: relative;
}
        .success { 
            color: #4CAF50; 
            font-size: 24px;
        }
        .error { 
            color: #f44336; 
            font-size: 24px;
        }
        .btn {
            background-color: #4CAF50;
            color: white;
            padding: 10px 20px;
            text-decoration: none;
            border-radius: 5px;
            display: inline-block;
            margin-top: 20px;
        }
        .warning {
            color: #FF9800;
            font-size: 24px;
        }
    </style>
</head>
<body>
  <div class='conLogo'>
        <img src='../asset/darktrans2.png' alt='Logo'>
    </div>
    <div class='container'>
        <h1 class='" . ($response["success"] ? "success" : (strpos($response["message"], "expired") !== false ? "warning" : "error")) . "'>" . ($response["success"] ? "✓" : (strpos($response["message"], "expired") !== false ? "!" : "✗")) . "</h1>
        <h2 class='" . ($response["success"] ? "success" : (strpos($response["message"], "expired") !== false ? "warning" : "error")) . "'>{$response["message"]}</h2>
        <p><a href='../../index.html' class='btn'>Return to Login</a></p>
    </div>
</body>
</html>";
