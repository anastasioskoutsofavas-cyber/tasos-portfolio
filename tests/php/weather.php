<?php
// Runs the weather handler on one request read from stdin as JSON, with Open-Meteo's answer given in the input in
// place of the real one, and prints what it answered and the addresses it fetched. Used by
// tests/unit/weather-php.test.ts.
require __DIR__ . '/../../public/api/weather-lib.php';

$in = json_decode(stream_get_contents(STDIN), true);
$fetched = [];
$fetch = function (string $url) use ($in, &$fetched): ?string {
    $fetched[] = $url;
    return $in['answer'] ?? null;
};
echo json_encode(['result' => weather_handle($in['server'], $fetch, $in['cache'], $in['now']), 'fetched' => $fetched]);
