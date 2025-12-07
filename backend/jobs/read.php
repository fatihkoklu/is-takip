<?php
require_once '../config/db.php';
require_once '../utils/auth.php';

$user_id = $_GET['user_id'] ?? null;
if (!$user_id) {
  http_response_code(400);
  echo json_encode(['status' => 'fail', 'msg' => 'user_id eksik']);
  exit;
}

$stmt = $pdo->prepare("SELECT * FROM jobs WHERE user_id = ? ORDER BY created_date DESC");
$stmt->execute([$user_id]);
$jobs = $stmt->fetchAll();

echo json_encode($jobs);
