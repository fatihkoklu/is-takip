<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../config/db.php';

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['id']) || !is_numeric($data['id'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Geçersiz veya eksik liste ID']);
    exit;
}

try {
    // Önce ilgili taskları sil (isteğe bağlı ama önerilir)
    $stmt = $pdo->prepare("DELETE FROM todo_tasks WHERE list_id = ?");
    $stmt->execute([$data['id']]);

    // Sonra listeyi sil
    $stmt = $pdo->prepare("DELETE FROM todo_lists WHERE id = ?");
    $stmt->execute([$data['id']]);

    echo json_encode(['status' => 'success']);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
