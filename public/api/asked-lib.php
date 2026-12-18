<?php
/**
 * The terminal's question log, as one function so it can be tested from the command line
 * (tests/unit/asked-php.test.ts). asked.php hands it the request, the folder the log is kept in, and a folder for the
 * hourly counts.
 *
 * Each question typed at the terminal's prompt arrives with the name of the answer it got (src/lib/asked.ts). Kept,
 * one line each and one file a month: the day, the question without any email address, phone number or link, and the
 * answer's name. Never kept: who asked (no address, no time of day, no browser). The web can't read the log
 * (.htaccess), and the deploy never removes it (scripts/deploy.sh).
 *
 * Written for PHP 7.0 and later, as the site's other handlers are (tests/unit/php-compat.test.ts).
 */

const ASKED_ORIGIN = 'https://tasos.outboxed.net';
// The names the terminal gives an answer: a written answer's id, a command, a page here, a site elsewhere, or none.
const ASKED_ANSWER = '/^(?:none|[a-z0-9-]{1,40}|cmd:[a-z]{1,12}|go:\/[a-z0-9\/#._-]{0,80}|out:[a-z0-9.-]{1,60})$/';
const ASKED_MAX_SENT = 2000; // bytes of question a page may send: the terminal's field holds 500 characters
const ASKED_MAX_KEPT = 300; // characters of question kept, as src/lib/asked.ts keeps them
const ASKED_MAX_MONTH = 2 * 1024 * 1024; // bytes a month's file may grow to
const ASKED_PER_HOUR = 120; // questions kept an hour from one address

/** The question as it is kept: what src/lib/asked.ts's scrub() does, done again here whatever the page sent. */
function asked_scrub(string $q): string
{
    $q = (string) preg_replace('/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/u', '[email]', $q);
    $q = (string) preg_replace('/\b(?:https?:\/\/|www\.)\S*[^\s.,!?;:)]/iu', '[link]', $q);
    $q = (string) preg_replace_callback('/\+?\d[\d\s().-]{5,}\d/u', function (array $m): string {
        return preg_match_all('/\d/', $m[0]) >= 7 ? '[number]' : $m[0];
    }, $q);
    $q = trim((string) preg_replace('/[\x00-\x1f\x7f\s]+/u', ' ', $q));
    $q = function_exists('mb_substr') ? mb_substr($q, 0, ASKED_MAX_KEPT, 'UTF-8') : substr($q, 0, ASKED_MAX_KEPT);
    return rtrim($q);
}

/**
 * @param array  $server the request's $_SERVER
 * @param array  $post   the request's $_POST: q, the question; a, the name of the answer it got
 * @param string $store  the folder the log is kept in, made with the first question
 * @param string $counts a folder for the hourly counts, kept by a hash of the sender's address
 * @param int    $now    the time, in seconds
 * @return array ['status' => int, 'headers' => string[]]
 */
function asked_handle(array $server, array $post, string $store, string $counts, int $now): array
{
    if (($server['REQUEST_METHOD'] ?? '') !== 'POST') {
        return ['status' => 405, 'headers' => ['Allow: POST']];
    }
    // Only the site's own pages send questions, and a browser always says where a POST comes from.
    if (($server['HTTP_ORIGIN'] ?? '') !== ASKED_ORIGIN) {
        return ['status' => 403, 'headers' => []];
    }
    $q = $post['q'] ?? null;
    $a = $post['a'] ?? null;
    if (!is_string($q) || !is_string($a) || strlen($q) > ASKED_MAX_SENT || !preg_match(ASKED_ANSWER, $a) || !preg_match('//u', $q)) {
        return ['status' => 400, 'headers' => []];
    }
    $kept = ['status' => 204, 'headers' => []];
    $q = asked_scrub($q);
    if ($q === '') {
        return $kept;
    }

    // Past ASKED_PER_HOUR an hour from one address, or a month's size, nothing more is kept, with the same answer, so
    // a flood learns nothing. The address is kept only as a hash, for the hour.
    $file = rtrim($counts, '/') . '/asked-' . hash('sha256', 'tasos-portfolio:asked:' . ($server['REMOTE_ADDR'] ?? '')) . '.json';
    $times = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
    $times = array_values(array_filter($times, function ($t) use ($now) {
        return is_int($t) && $t > $now - 3600;
    }));
    if (count($times) >= ASKED_PER_HOUR) {
        return $kept;
    }
    $log = rtrim($store, '/') . '/' . gmdate('Y-m', $now) . '.jsonl';
    clearstatcache();
    if (is_file($log) && filesize($log) >= ASKED_MAX_MONTH) {
        return $kept;
    }
    if (!is_dir($store) && !@mkdir($store, 0755, true) && !is_dir($store)) {
        return ['status' => 500, 'headers' => []];
    }
    $line = json_encode(['date' => gmdate('Y-m-d', $now), 'q' => $q, 'a' => $a], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($line === false || @file_put_contents($log, $line . "\n", FILE_APPEND | LOCK_EX) === false) {
        return ['status' => 500, 'headers' => []];
    }
    $times[] = $now;
    @file_put_contents($file, json_encode($times), LOCK_EX);
    return $kept;
}
