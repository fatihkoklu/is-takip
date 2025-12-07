<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../config/db.php';

$data = json_decode(file_get_contents('php://input'), true);

if (empty($data['id'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Eksik parametre: id']);
    exit;
}

try {
    $fields = [];
    $params = [];

    if (isset($data['title'])) {
        $fields[] = "title = ?";
        $params[] = $data['title'];
    }
    if (isset($data['description'])) {
        $fields[] = "description = ?";
        $params[] = $data['description'];
    }
    if (isset($data['due_date'])) {
        $fields[] = "due_date = ?";
        $params[] = $data['due_date'];
    }
    if (isset($data['assigned_to'])) {
        $fields[] = "assigned_to = ?";
        $params[] = $data['assigned_to'];
    }
    if (isset($data['priority'])) {
        $fields[] = "priority = ?";
        $params[] = $data['priority'];
    }
    if (isset($data['list_id'])) {
        $fields[] = "list_id = ?";
        $params[] = $data['list_id'];
    }
    if (array_key_exists('parent_task_id', $data)) {
        $fields[] = "parent_task_id = ?";
        $params[] = $data['parent_task_id'];
    }

    if (count($fields) === 0) {
        echo json_encode(['status' => 'error', 'message' => 'Güncellenecek alan yok']);
        exit;
    }

    $params[] = $data['id'];
    $sql = "UPDATE todo_tasks SET " . implode(", ", $fields) . " WHERE id = ?";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    echo json_encode(['status' => 'success']);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
