<?php
// London's weather for the terminal (src/lib/weather.ts). The work lives in weather-lib.php; the reading is kept in the
// server's temporary folder, under a name of this folder's own.
require __DIR__ . '/weather-lib.php';

$result = weather_handle($_SERVER, 'weather_fetch', sys_get_temp_dir() . '/site-weather-' . md5(__DIR__) . '.json', time());

http_response_code($result['status']);
foreach ($result['headers'] as $header) {
    header($header);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'HEAD') {
    echo $result['body'];
}
