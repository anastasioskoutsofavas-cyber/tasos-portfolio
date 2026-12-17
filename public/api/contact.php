<?php
// The footer's questions post here (src/components/ContactFlow.tsx). The checks live in contact-lib.php; the
// recipient and the sender come from the settings the deploy writes, which the web can't read (.htaccess).
require __DIR__ . '/contact-lib.php';

$settings = __DIR__ . '/contact-config.php';
$config = is_file($settings) ? require $settings : null;
$result = contact_handle($_SERVER, $_POST, $config, 'mail', sys_get_temp_dir(), time());

http_response_code($result['status']);
foreach ($result['headers'] as $header) {
    header($header);
}
echo $result['body'];
