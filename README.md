# Skip Eat

A web app for ordering food ahead so you can skip the line. Owners post their menu and manage orders. Students and staff browse today's menu, place orders and track them.

Built with PHP, MySQL/MariaDB, HTML, CSS and JavaScript, with PHPMailer for email verification.

## Features

- Sign-up with email verification, and login lockout after repeated failed attempts
- **Owner dashboard:** add, edit, delete and hide products, view orders and update their status, and see reports
- **Student/staff dashboard:** browse today's menu, check out, and view your orders and order history
- Profile and password settings

## Requirements

- PHP 8 with the `mysqli` extension
- MySQL or MariaDB
- [Composer](https://getcomposer.org/)
- A Gmail account with an [app password](https://myaccount.google.com/apppasswords) for sending verification emails

The easiest setup is [XAMPP](https://www.apachefriends.org/), which includes Apache, PHP and MariaDB.

## Setup

1. Clone the repo into your web root, for example `C:\xampp\htdocs\skip-eat`.
2. Install the PHP dependencies:
   ```
   composer install
   ```
3. Create the database. In phpMyAdmin, create a database called `skipeatdb` and import `schema.sql`. That file has the table structure only, with no data.
4. Check the database settings in `php/connection.php`. The defaults are `localhost` and user `root` with no password.
5. Set up email:
   - Copy `php/config/secrets.example.php` to `php/config/secrets.php` and put your Gmail app password in it. Git ignores `secrets.php`, so it is never committed.
   - Set your Gmail address (`SMTP_USER` and `FROM_EMAIL`) in `php/email_config.php`.
6. Start Apache and MySQL, then open `http://localhost/skip-eat/`.

## Project structure

| Path | Contents |
|---|---|
| `*.html` | Pages: login, sign-up, dashboards, menu, orders, profile, settings |
| `php/` | Back-end endpoints for auth, products, orders and profile |
| `php/config/` | Secrets (ignored by Git) and the template for them |
| `scripts/` | Front-end JavaScript for each page |
| `styles/`, `asset/`, `templates/` | CSS, images and email templates |
| `uploads/` | Product images |
| `schema.sql` | Database structure |
