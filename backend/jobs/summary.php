<?php
require_once '../config/db.php';
require_once '../utils/auth.php';

header('Content-Type: application/json');

// Kullanıcı bazında toplam fiyat (yalnızca aktif işler)
$stmt = $pdo->query("
  SELECT 
    u.username, 
    COALESCE(SUM(CASE WHEN j.is_deleted = 0 THEN j.price ELSE 0 END), 0) as total
  FROM users u
  LEFT JOIN jobs j ON u.user_id = j.user_id
  GROUP BY u.user_id
");

$totals = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Başlangıç verileri
$response = [
  'totals' => [],
  'difference' => null,
  'total_fatih' => 0,
  'total_kubra' => 0
];

// Kullanıcı verilerini ayrıştır
foreach ($totals as $row) {
  $username = strtolower(trim($row['username']));
  $total = (float)$row['total'];

  if ($username === 'fatih') {
    $response['total_fatih'] = $total;
  } elseif ($username === 'kübra' || $username === 'kubra') {
    $response['total_kubra'] = $total;
  }

  $response['totals'][] = $row;
}

// Fark hesapla
$fatih = $response['total_fatih'];
$kubra = $response['total_kubra'];

if ($fatih > $kubra) {
  $response['difference'] = "Fatih: " . number_format($fatih - $kubra, 2) . "₺ önde";
} elseif ($kubra > $fatih) {
  $response['difference'] = "Kübra: " . number_format($kubra - $fatih, 2) . "₺ önde";
} else {
  $response['difference'] = "Durum eşit!";
}

echo json_encode($response);
