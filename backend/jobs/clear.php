<?php
require_once '../config/db.php';
require_once '../utils/auth.php';

// 1. Farkı hesapla
$stmt = $pdo->query("
  SELECT u.user_id, u.username, COALESCE(SUM(j.price),0) as total
  FROM users u
  LEFT JOIN jobs j ON u.user_id = j.user_id
  GROUP BY u.user_id
  ORDER BY total DESC
");

$users = $stmt->fetchAll();
if (count($users) < 2) {
  echo json_encode(['status' => 'fail', 'msg' => 'Yetersiz kullanıcı']);
  exit;
}

$top_user = $users[0];
$bottom_user = $users[1];
$fark = $top_user['total'] - $bottom_user['total'];

// 2. Tüm işleri çöp kutusuna taşı (is_deleted = 1 olarak güncelle)
$stmt = $pdo->prepare("UPDATE jobs SET is_deleted = 1 WHERE is_deleted = 0");
$stmt->execute();

// 3. Farkı yeni iş olarak ekle
if ($fark > 0) {
  $stmt = $pdo->prepare("INSERT INTO jobs (user_id, job_type, description, price) VALUES (?, ?, ?, ?)");
  $stmt->execute([$top_user['user_id'], "Temizlik Sonrası Fark", "Otomatik eklenen fark", $fark]);
}

echo json_encode(['status' => 'success', 'fark' => $fark]);
