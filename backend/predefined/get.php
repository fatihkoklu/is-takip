<?php
require_once '../config/db.php';
require_once '../utils/auth.php';

$stmt = $pdo->query("SELECT * FROM predefined_jobs ORDER BY job_type ASC");
$jobs = $stmt->fetchAll();

echo json_encode($jobs);
