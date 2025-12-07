<?php
require_once '../config/db.php';
require_once '../utils/auth.php';

header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);

$job_id = isset($data['job_id']) ? intval($data['job_id']) : null;
$user_id = isset($data['user_id']) ? intval($data['user_id']) : null;
$job_type = trim($data['job_type'] ?? '');
$description = trim($data['description'] ?? '');
$price = isset($data['price']) ? floatval($data['price']) : null;

if (!$job_id || !$user_id || !$job_type || $price === null) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Eksik ya da geçersiz veri girdiniz.'
    ]);
    exit;
}

try {
    $stmt = $pdo->prepare("UPDATE jobs SET user_id = ?, job_type = ?, description = ?, price = ? WHERE job_id = ?");
    $stmt->execute([$user_id, $job_type, $description, $price, $job_id]);

    if ($stmt->rowCount() > 0) {
        echo json_encode([
            'status' => 'success',
            'message' => 'İş başarıyla güncellendi.'
        ]);
    } else {
        echo json_encode([
            'status' => 'error',
            'message' => 'İş bulunamadı veya değişiklik yapılmadı.'
        ]);
    }
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Veritabanı hatası: ' . $e->getMessage()
    ]);
}
