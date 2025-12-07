<?php
require_once '../config/db.php';
require_once '../utils/auth.php';

header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);

// Zorunlu alan kontrolü
$user_id = $data['user_id'] ?? null;
$job_type = $data['job_type'] ?? null;
$description = trim($data['description'] ?? '');
$price = $data['price'] ?? null;

if (!$user_id || !$job_type || !is_numeric($price)) {
    echo json_encode(['status' => 'error', 'message' => 'Eksik veya geçersiz veri.']);
    exit;
}

// Eğer açıklama boşsa ama iş türü seçilmişse açıklamayı boş bırak, fiyatı iş türünden getir
if ($description === '' && $job_type !== 'Serbest') {
    // İş türünün tanımlı olduğu fiyatı çek
    $stmt = $pdo->prepare("SELECT price FROM predefined_jobs WHERE job_type = ?");
    $stmt->execute([$job_type]);
    $job = $stmt->fetch();

    if ($job) {
        $price = $job['price']; // Eğer override yapılmamışsa güncelle
    }
}

// Ekle
$stmt = $pdo->prepare("INSERT INTO jobs (user_id, job_type, description, price) VALUES (?, ?, ?, ?)");
$stmt->execute([$user_id, $job_type, $description, $price]);

echo json_encode(['status' => 'success']);
