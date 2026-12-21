<?php
// Wholesale sample / quote requests: stored and emailed to the shop.
declare(strict_types=1);
require __DIR__ . '/_lib.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') kb_fail(405, 'Use POST.');
$in = kb_input();
if (!empty($in['company'])) kb_json(200, ['ok' => true]); // honeypot: pretend success
kb_rate_limit('quote', 5, 900);
$f = [];
foreach (['name' => 80, 'org' => 120, 'email' => 120, 'phone' => 30, 'country' => 60, 'interest' => 40, 'volume' => 80, 'message' => 2000] as $k => $max) {
    $f[$k] = kb_str($in[$k] ?? '', $max);
}
if ($f['name'] === '' || !filter_var($f['email'], FILTER_VALIDATE_EMAIL)) kb_fail(400, 'Please add your name and a valid email.');
$f['at'] = gmdate('c');
file_put_contents(kb_dir('quotes') . '/' . gmdate('Ymd-His') . '-' . bin2hex(random_bytes(3)) . '.json', json_encode($f, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
$body = '';
foreach ($f as $k => $v) $body .= ucfirst($k) . ': ' . $v . "\n";
kb_mail(kb_config()['shop_email'], 'Wholesale request: ' . ($f['org'] ?: $f['name']), $body, $f['email']);
kb_json(200, ['ok' => true]);
