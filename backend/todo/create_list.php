<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../config/db.php';

$data = json_decode(file_get_contents('php://input'), true);
if (empty($data['title'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Liste başlığı boş olamaz']);
    exit;
}

try {
    $stmt = $pdo->prepare("INSERT INTO todo_lists (title) VALUES (?)");
    $stmt->execute([$data['title']]);
    echo json_encode(['status' => 'success', 'id' => $pdo->lastInsertId()]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
