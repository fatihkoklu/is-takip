<?php
session_start();
require_once '../config/db.php';

// Gelen JSON verisini oku
$data = json_decode(file_get_contents('php://input'), true);

// Formdan gelen şifre
$password = $data['password'] ?? '';

// Hashlenmiş doğru şifre: "admin123"
$stored_hash = '$2y$10$RLWftP0u0UwHV9at8k1VKuPKBeEUcytszVv3M.aBR/f0jx9QNTq8y';


// Şifre doğrulama
if (password_verify($password, $stored_hash)) {
  $_SESSION['auth'] = true;
  echo json_encode(['status' => 'success']);
} else {
  http_response_code(401);
  echo json_encode(['status' => 'fail', 'msg' => 'Geçersiz şifre']);
}
?>
