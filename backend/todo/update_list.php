<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../config/db.php';

$data = json_decode(file_get_contents('php://input'), true);
if (empty($data['id']) || empty($data['title'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Eksik parametre']);
    exit;
}

try {
    $stmt = $pdo->prepare("UPDATE todo_lists SET title = ? WHERE id = ?");
    $stmt->execute([$data['title'], $data['id']]);
    echo json_encode(['status' => 'success']);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
