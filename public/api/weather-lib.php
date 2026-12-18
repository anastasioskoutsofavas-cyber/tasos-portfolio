<?php
/**
 * London's weather for the terminal ("what's the weather in london?", src/lib/weather.ts), as one function so it can
 * be tested from the command line (tests/unit/weather-php.test.ts). weather.php hands it the request, the way to fetch
 * and a file to keep the reading in.
 *
 * The reading (the temperature, the sky's weather code, and whether it's day) comes from Open-Meteo, whose data is
 * CC BY 4.0 (the terminal credits it). It is asked at most once every 20 minutes, however many visitors ask, and the
 * same fixed address every time: nothing of a visitor's goes to it, and their browser only ever asks this site. When
 * Open-Meteo can't be reached, it tries again after five minutes, and the last reading serves for up to six hours;
 * after that, 503, and the terminal says it can't see the sky.
 *
 * Written for PHP 7.0 and later, as the site's other handlers are: no nullable types (tests/unit/weather-php.test.ts).
 */

const WEATHER_SOURCE = 'https://api.open-meteo.com/v1/forecast?latitude=51.5072&longitude=-0.1276&current=temperature_2m,weather_code,is_day&timezone=Europe%2FLondon';
const WEATHER_FRESH = 20 * 60; // seconds a reading is kept before Open-Meteo is asked again
const WEATHER_STALE = 6 * 3600; // seconds an older reading still serves while Open-Meteo can't be reached
const WEATHER_BROWSER = 600; // seconds a browser may keep the answer
const WEATHER_RETRY = 5 * 60; // seconds it waits after Open-Meteo fails before asking again

/**
 * A reading as this site gives it, from what Open-Meteo sent: null unless every part is there and sensible.
 *
 * @param string|null $sent
 * @return array|null
 */
function weather_reading($sent)
{
    $data = json_decode((string) $sent, true);
    $now = is_array($data) && isset($data['current']) && is_array($data['current']) ? $data['current'] : null;
    if ($now === null) {
        return null;
    }
    $t = $now['temperature_2m'] ?? null;
    $code = $now['weather_code'] ?? null;
    $day = $now['is_day'] ?? null;
    if (!(is_int($t) || is_float($t)) || $t < -50 || $t > 50 || !is_int($code) || $code < 0 || $code > 99 || ($day !== 0 && $day !== 1)) {
        return null;
    }
    // (int) round() never gives minus zero, as -0.2 rounded would read.
    return ['t' => (int) round($t), 'code' => $code, 'day' => $day === 1];
}

/**
 * What was kept, if it can be read: when it was fetched, and the reading.
 *
 * @return array|null
 */
function weather_kept(string $cache)
{
    $kept = is_file($cache) ? json_decode((string) @file_get_contents($cache), true) : null;
    $r = is_array($kept) && is_array($kept['reading'] ?? null) ? $kept['reading'] : null;
    if (!is_int($kept['at'] ?? null) || $r === null || !is_int($r['t'] ?? null) || $r['t'] < -50 || $r['t'] > 50
        || !is_int($r['code'] ?? null) || $r['code'] < 0 || $r['code'] > 99 || !is_bool($r['day'] ?? null)) {
        return null;
    }
    return ['at' => $kept['at'], 'reading' => ['t' => $r['t'], 'code' => $r['code'], 'day' => $r['day']]];
}

/**
 * @param array    $server the request's $_SERVER
 * @param callable $fetch  fetches a URL: its body, or null when it can't
 * @param string   $cache  the file the reading is kept in
 * @param int      $now    the time, in seconds
 * @return array{status: int, headers: string[], body: string}
 */
function weather_handle(array $server, callable $fetch, string $cache, int $now): array
{
    $method = $server['REQUEST_METHOD'] ?? '';
    if ($method !== 'GET' && $method !== 'HEAD') {
        return ['status' => 405, 'headers' => ['Allow: GET, HEAD', 'Cache-Control: no-store'], 'body' => ''];
    }
    $answer = function (array $reading): array {
        return [
            'status' => 200,
            'headers' => ['Content-Type: application/json; charset=utf-8', 'Cache-Control: public, max-age=' . WEATHER_BROWSER, 'X-Content-Type-Options: nosniff'],
            'body' => (string) json_encode($reading),
        ];
    };

    $kept = weather_kept($cache);
    if ($kept !== null && $now - $kept['at'] < WEATHER_FRESH) {
        return $answer($kept['reading']);
    }
    // One request asks Open-Meteo at a time; another that comes meanwhile waits, then has what it got.
    $lock = @fopen($cache . '.lock', 'c');
    if ($lock !== false) {
        flock($lock, LOCK_EX);
    }
    $kept = weather_kept($cache);
    $reading = $kept !== null && $now - $kept['at'] < WEATHER_FRESH ? $kept['reading'] : null;
    // After a failure it waits a while before asking again: a server that can't reach Open-Meteo would otherwise
    // spend seconds on every question, waiting for it.
    $failed = $cache . '.failed';
    $waiting = is_file($failed) && $now - (int) @file_get_contents($failed) < WEATHER_RETRY;
    if ($reading === null && !$waiting) {
        $reading = weather_reading($fetch(WEATHER_SOURCE));
        if ($reading !== null) {
            @file_put_contents($cache, json_encode(['at' => $now, 'reading' => $reading]), LOCK_EX);
            @unlink($failed);
        } else {
            @file_put_contents($failed, (string) $now, LOCK_EX);
        }
    }
    if ($lock !== false) {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
    if ($reading === null && $kept !== null && $now - $kept['at'] < WEATHER_STALE) {
        $reading = $kept['reading'];
    }
    return $reading !== null
        ? $answer($reading)
        : ['status' => 503, 'headers' => ['Cache-Control: no-store', 'Retry-After: 600'], 'body' => ''];
}

/**
 * Fetches a URL within a few seconds, with cURL where the server has it: the body, or null.
 *
 * @return string|null
 */
function weather_fetch(string $url)
{
    $agent = 'site-weather/1.0';
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_TIMEOUT => 4,
            CURLOPT_FAILONERROR => true,
            CURLOPT_USERAGENT => $agent,
        ]);
        $body = curl_exec($c);
        if (PHP_VERSION_ID < 80000) {
            curl_close($c); // a no-op from PHP 8, and deprecated later
        }
        return is_string($body) ? $body : null;
    }
    if (filter_var(ini_get('allow_url_fopen'), FILTER_VALIDATE_BOOLEAN)) {
        $context = stream_context_create(['http' => ['timeout' => 4, 'user_agent' => $agent, 'ignore_errors' => false]]);
        $body = @file_get_contents($url, false, $context);
        return is_string($body) ? $body : null;
    }
    return null;
}
