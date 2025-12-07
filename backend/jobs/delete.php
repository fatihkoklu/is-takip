<?php
require_once '../config/db.php';
require_once '../utils/auth.php';

header('Content-Type: application/json');

// Gelen veriyi JSON olarak al
$data = json_decode(file_get_contents("php://input"), true);
$job_id = isset($data['job_id']) ? intval($data['job_id']) : null;

// ID kontrolü
if (!$job_id) {
    echo json_encode([
        "status" => "error",
        "message" => "İş numarası geçersiz veya eksik."
    ]);
    exit;
}

try {
    // Sadece is_deleted = 0 olan işler silinebilir
    $stmt = $pdo->prepare("UPDATE jobs SET is_deleted = 1 WHERE job_id = ? AND is_deleted = 0");
    $stmt->execute([$job_id]);

    if ($stmt->rowCount() === 0) {
        echo json_encode([
            "status" => "error",
            "message" => "İş bulunamadı veya zaten çöp kutusunda."
        ]);
    } else {
        echo json_encode([
            "status" => "success",
            "message" => "İş çöp kutusuna taşındı."
        ]);
    }

} catch (PDOException $e) {
    echo json_encode([
        "status" => "error",
        "message" => "Veritabanı hatası: " . $e->getMessage()
    ]);
}
