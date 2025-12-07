<?php
require_once '../config/db.php'; // Veritabanı bağlantısı
require_once '../utils/auth.php';
// Arama terimi
$searchTerm = isset($_GET['search']) ? $_GET['search'] : '';

// SQL Sorgusu: description kolonunda arama yapıyoruz
$sql = "SELECT * FROM jobs WHERE description LIKE :searchTerm AND is_deleted = 0";
$stmt = $pdo->prepare($sql);
$stmt->execute(['searchTerm' => "%$searchTerm%"]);

// Arama sonuçlarını diziye ekleyelim
$jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

// JSON formatında sonuçları döndürelim
echo json_encode($jobs);
?>
