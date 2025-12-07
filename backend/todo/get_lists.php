<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../config/db.php';

try {
    $stmtLists = $pdo->query("SELECT id, title FROM todo_lists ORDER BY id");
    $lists = $stmtLists->fetchAll(PDO::FETCH_ASSOC);

    foreach ($lists as &$list) {
        $stmtTasks = $pdo->prepare("SELECT * FROM todo_tasks WHERE list_id = ? AND parent_task_id IS NULL ORDER BY position");
        $stmtTasks->execute([$list['id']]);
        $list['tasks'] = $stmtTasks->fetchAll(PDO::FETCH_ASSOC);

        foreach ($list['tasks'] as &$task) {
            $stmtSubtasks = $pdo->prepare("SELECT * FROM todo_tasks WHERE parent_task_id = ? ORDER BY position");
            $stmtSubtasks->execute([$task['id']]);
            $task['subtasks'] = $stmtSubtasks->fetchAll(PDO::FETCH_ASSOC);
        }
    }

    echo json_encode($lists);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
