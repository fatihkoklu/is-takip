<?php
require_once '../config/db.php';
require_once '../utils/auth.php'; // (gerekirse yetkilendirme)

header('Content-Type: application/json');

try {
    $input = json_decode(file_get_contents("php://input"), true);

    // Tek bir iş siliniyorsa
    if (isset($input['job_id'])) {
        $job_id = intval($input['job_id']);

        $stmt = $pdo->prepare("DELETE FROM jobs WHERE job_id = ? AND is_deleted = 1");
        $stmt->execute([$job_id]);

        if ($stmt->rowCount()) {
            echo json_encode(['status' => 'success', 'message' => 'İş tamamen silindi.']);
        } else {
            echo json_encode(['status' => 'error', 'message' => 'İş bulunamadı veya zaten silinmiş.']);
        }

    } else {
        // Tüm silinmiş işleri temizle
        $stmt = $pdo->prepare("DELETE FROM jobs WHERE is_deleted = 1");
        $stmt->execute();

        echo json_encode(['status' => 'success', 'message' => 'Tüm silinmiş işler kalıcı olarak temizlendi.']);
    }

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Veritabanı hatası: ' . $e->getMessage()
    ]);
}
