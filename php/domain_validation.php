<?php
// domain_validation.php

/**
 * Check if an email domain is valid and exists
 * @param string $email Email address to validate
 * @return array Validation result with success status and message
 */
function validateEmailDomain($email) {
    // First, validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return ['success' => false, 'message' => 'Invalid email format'];
    }
    
    // Extract domain from email
    $domain = substr(strrchr($email, "@"), 1);
    
    // Check for disposable email domains (optional)
    $disposableDomains = [
        'tempmail.com', '10minutemail.com', 'guerrillamail.com', 'mailinator.com',
        'throwawaymail.com', 'fakeinbox.com', 'dispostable.com', 'yopmail.com'
    ];
    
    if (in_array($domain, $disposableDomains)) {
        return ['success' => false, 'message' => 'Disposable email addresses are not allowed'];
    }
    
    // Check if domain has valid MX records
    if (!checkdnsrr($domain, 'MX')) {
        return ['success' => false, 'message' => 'Email domain does not exist'];
    }
    
    return ['success' => true, 'message' => 'Valid email domain'];
}