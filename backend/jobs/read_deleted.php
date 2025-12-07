<?php
require_once '../config/db.php'; // Veritabanı bağlantısı

// Kullanıcı ID'sini al
$user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : 0;

if ($user_id === 0) {
    // Eğer geçerli bir kullanıcı ID'si yoksa, hata mesajı döndür
    echo json_encode(['status' => 'error', 'message' => 'Geçerli bir kullanıcı ID\'si yok.']);
    exit;
}

try {
    // Veritabanından silinen işleri al
    $query = "SELECT * FROM jobs WHERE is_deleted = 1 AND user_id = ?";  // Kullanıcıya özel sorgu
    $stmt = $pdo->prepare($query);
    $stmt->execute([$user_id]);

    // Sonuçları al
    $deletedJobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Sonuçları JSON formatında döndür
    echo json_encode($deletedJobs);

} catch (PDOException $e) {
    // Hata durumunda JSON yanıtı döndür
    echo json_encode(['status' => 'error', 'message' => 'Veritabanı hatası: ' . $e->getMessage()]);
}
?>
