<?php
require_once __DIR__ . '/../config/db.php';  // config klasöründen db.php'yi dahil et
header('Content-Type: application/json');

try {
    if (!isset($pdo)) {
        throw new Exception("PDO bağlantısı bulunamadı!");
    }

    $stmt = $pdo->prepare("UPDATE jobs SET is_deleted = 0 WHERE is_deleted = 1");
    $stmt->execute();

    echo json_encode(['status' => 'success', 'message' => 'Çöp kutusundaki tüm silinmiş işler geri getirildi.']);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Sunucu hatası: ' . $e->getMessage()]);
}
