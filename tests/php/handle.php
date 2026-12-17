<?php
// Runs the contact handler on one request read from stdin as JSON, with mail() replaced by a recorder, and prints
// what it answered and what it would have sent. Used by tests/unit/contact-php.test.ts.
require __DIR__ . '/../../public/api/contact-lib.php';

$in = json_decode(stream_get_contents(STDIN), true);
$sent = [];
$send = function (string $to, string $subject, string $body, string $headers) use (&$sent, $in): bool {
    $sent[] = compact('to', 'subject', 'body', 'headers');
    return $in['sendWorks'] ?? true;
};
$result = contact_handle($in['server'], $in['post'] ?? [], $in['config'] ?? null, $send, $in['store'], $in['now'] ?? time());
echo json_encode(['result' => $result, 'sent' => $sent]);
