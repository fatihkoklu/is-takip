<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../config/db.php';

$data = json_decode(file_get_contents('php://input'), true);

if (empty($data['list_id']) || empty($data['title'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Liste ID ve Başlık zorunlu']);
    exit;
}

$title = $data['title'];
$description = $data['description'] ?? '';
$due_date = $data['due_date'] ?? null;
$assigned_to = $data['assigned_to'] ?? null;
$priority = $data['priority'] ?? 'normal';
$parent_task_id = $data['parent_task_id'] ?? null;

try {
    $stmtPos = $pdo->prepare("SELECT MAX(position) as max_pos FROM todo_tasks WHERE list_id = ?");
    $stmtPos->execute([$data['list_id']]);
    $maxPos = $stmtPos->fetch(PDO::FETCH_ASSOC)['max_pos'] ?? 0;
    $newPos = $maxPos + 1;

    $stmt = $pdo->prepare("INSERT INTO todo_tasks (list_id, title, description, due_date, assigned_to, priority, parent_task_id, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([$data['list_id'], $title, $description, $due_date, $assigned_to, $priority, $parent_task_id, $newPos]);

    echo json_encode(['status' => 'success', 'id' => $pdo->lastInsertId()]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
