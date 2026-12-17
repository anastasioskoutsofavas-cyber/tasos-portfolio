<?php
// The terminal's prompt posts each question here with the name of the answer it got (src/lib/asked.ts). The checks
// live in asked-lib.php. The log is kept in asked/, which the web can't read (.htaccess) and the deploy never removes.
require __DIR__ . '/asked-lib.php';

$result = asked_handle($_SERVER, $_POST, __DIR__ . '/asked', sys_get_temp_dir(), time());

http_response_code($result['status']);
foreach ($result['headers'] as $header) {
    header($header);
}
