<?php
/**
 * The footer's contact handler, as one function so it can be tested from the command line
 * (tests/unit/contact-php.test.ts). contact.php hands it the request, the settings and PHP's mail().
 *
 * Written for PHP 7.0 and later, as the site's other handlers are (tests/unit/php-compat.test.ts). The checks match
 * src/lib/contact.ts, which the visitor meets first.
 */

const CONTACT_TOPICS = [
    'role' => 'a role',
    'project' => 'project work',
    'question' => 'a question',
    'other' => 'something else',
];
const CONTACT_HOST = 'tasos.outboxed.net';
const CONTACT_ORIGINS = ['https://' . CONTACT_HOST];
const CONTACT_PER_HOUR = 5;
const CONTACT_MIN_MS = 3000;

/**
 * @param array         $server  the request's $_SERVER
 * @param array         $post    the request's $_POST
 * @param array|null    $config  ['to' => recipient, 'from' => optional sender], or null when the deploy wrote none
 * @param callable      $send    mail()'s signature: (to, subject, body, headers) => bool
 * @param string        $store   a folder for the hourly counts, kept by a hash of the sender's address
 * @param int           $now     the time, in seconds
 * @return array ['status' => int, 'headers' => string[], 'body' => string]
 */
function contact_handle(array $server, array $post, $config, callable $send, string $store, int $now): array
{
    $json = strpos($server['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
    // A browser that ran the script asks for JSON; a plain form gets a page.
    $answer = function (bool $ok, int $status) use ($json): array {
        if ($json) {
            return ['status' => $status, 'headers' => ['Content-Type: application/json'], 'body' => json_encode(['ok' => $ok])];
        }
        return ['status' => 303, 'headers' => ['Location: ' . ($ok ? '/contact/sent/' : '/contact/failed/')], 'body' => ''];
    };

    if (($server['REQUEST_METHOD'] ?? '') !== 'POST') {
        return ['status' => 405, 'headers' => ['Allow: POST'], 'body' => ''];
    }
    $origin = $server['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && !in_array($origin, CONTACT_ORIGINS, true)) {
        return $answer(false, 403);
    }

    // Spam gets the answer a person would, so it learns nothing: the hidden trap, and a form sent too quickly.
    if (trim((string) ($post['website'] ?? '')) !== '') {
        return $answer(true, 200);
    }
    if (isset($post['elapsed']) && is_numeric($post['elapsed']) && (int) $post['elapsed'] < CONTACT_MIN_MS) {
        return $answer(true, 200);
    }

    $topic = (string) ($post['topic'] ?? '');
    $other = trim((string) ($post['other'] ?? ''));
    $message = trim((string) ($post['message'] ?? ''));
    $name = trim((string) ($post['name'] ?? ''));
    $email = trim((string) ($post['email'] ?? ''));
    $oneLine = function (string $s): bool {
        return strpbrk($s, "\r\n") === false;
    };
    $len = function (string $s): int {
        return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
    };
    $valid = isset(CONTACT_TOPICS[$topic])
        && $len($other) <= 100
        && $message !== '' && $len($message) <= 5000
        && $name !== '' && $len($name) <= 100 && $oneLine($name)
        && strlen($email) <= 254 && $oneLine($email) && filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
    if (!$valid) {
        return $answer(false, 400);
    }
    if (!is_array($config) || empty($config['to'])) {
        return $answer(false, 500);
    }
    // Sent as the site, from its own host, which the domain's SPF lists as a sender.
    $from = !empty($config['from']) ? $config['from'] : 'Tasos\'s portfolio <no-reply@' . CONTACT_HOST . '>';

    // At most CONTACT_PER_HOUR an hour from one address. The address is kept only as a hash.
    $file = rtrim($store, '/') . '/contact-' . hash('sha256', 'tasos-portfolio:' . ($server['REMOTE_ADDR'] ?? '')) . '.json';
    $times = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
    $times = array_values(array_filter($times, function ($t) use ($now) {
        return is_int($t) && $t > $now - 3600;
    }));
    if (count($times) >= CONTACT_PER_HOUR) {
        return $answer(true, 200);
    }

    // Only fixed words and the checked address reach the headers; everything the visitor wrote goes in the body.
    $about = CONTACT_TOPICS[$topic] . ($other !== '' ? ' (' . str_replace(["\r", "\n"], ' ', $other) . ')' : '');
    $body = "Name: {$name}\nEmail: {$email}\nAbout: {$about}\n\n{$message}\n";
    $headers = implode("\r\n", [
        'From: ' . $from,
        'Reply-To: ' . $email,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ]);
    if (!$send($config['to'], 'Portfolio: ' . CONTACT_TOPICS[$topic], $body, $headers)) {
        return $answer(false, 500);
    }
    $times[] = $now;
    @file_put_contents($file, json_encode($times), LOCK_EX);
    return $answer(true, 200);
}
