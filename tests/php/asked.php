<?php
// Runs the question log's handler on one request read from stdin as JSON and prints what it answered. Used by
// tests/unit/asked-php.test.ts.
require __DIR__ . '/../../public/api/asked-lib.php';

$in = json_decode(stream_get_contents(STDIN), true);
echo json_encode(asked_handle($in['server'], $in['post'] ?? [], $in['store'], $in['counts'], $in['now'] ?? time()));
