<?php
session_start();

if (!isset($_SESSION['auth']) || $_SESSION['auth'] !== true) {
  http_response_code(403);
  echo json_encode(['status' => 'unauthorized']);
  exit;
}
