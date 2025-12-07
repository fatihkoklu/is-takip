<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../config/db.php';
$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['id'])) {
    echo json_encode(['status' => 'error', 'message' => 'ID eksik']);
    exit;
}

$id = intval($data['id']);

try {
    $pdo = new PDO('mysql:host=localhost;dbname=todo', 'root', 'password'); // DB bilgilerini güncelle
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Önce alt görevleri sil (opsiyonel)
    $stmt = $pdo->prepare('DELETE FROM tasks WHERE parent_task_id = :id');
    $stmt->execute(['id' => $id]);

    // Görevi sil
    $stmt = $pdo->prepare('DELETE FROM tasks WHERE id = :id');
    $stmt->execute(['id' => $id]);

    echo json_encode(['status' => 'success']);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
