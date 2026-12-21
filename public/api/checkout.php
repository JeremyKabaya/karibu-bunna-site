<?php
// Starts a payment: prices the order on the server, saves it as pending, and asks Paystack for a checkout link.
declare(strict_types=1);
require __DIR__ . '/_lib.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') kb_fail(405, 'Use POST.');
$in = kb_input();
if (!empty($in['company'])) kb_fail(400, 'Could not process this order.'); // honeypot
kb_rate_limit('checkout', 12, 600);

$fulfilment = ($in['fulfilment'] ?? '') === 'delivery' ? 'delivery' : 'pickup';
$name = kb_str($in['name'] ?? '', 80);
$phone = kb_str($in['phone'] ?? '', 30);
$email = filter_var(kb_str($in['email'] ?? '', 120), FILTER_VALIDATE_EMAIL) ?: '';
$area = kb_str($in['area'] ?? '', 80);
$address = kb_str($in['address'] ?? '', 300);
$when = ($in['when'] ?? '') === 'later' ? 'Later today' : 'As soon as possible';
$notes = kb_str($in['notes'] ?? '', 500);
if ($name === '' || strlen(kb_phone_e164($phone)) < 9 || $email === '') kb_fail(400, 'Please add your name, phone and email.');
if ($fulfilment === 'delivery' && $address === '') kb_fail(400, 'Please tell us where to deliver.');

$priced = kb_price_order(is_array($in['lines'] ?? null) ? $in['lines'] : [], $fulfilment);
$cfg = kb_config();
$ref = 'KB-' . gmdate('ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));
$order = $priced + [
    'reference' => $ref, 'status' => 'pending', 'created_at' => gmdate('c'),
    'fulfilment' => $fulfilment, 'area' => $area, 'address' => $address, 'when' => $when,
    'name' => $name, 'phone' => $phone, 'email' => $email, 'notes' => $notes,
];
file_put_contents(kb_order_path('pending', $ref), json_encode($order, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);

$site = rtrim($cfg['site_url'], '/');
$res = kb_paystack('POST', '/transaction/initialize', [
    'email' => $email,
    'amount' => $order['total'] * 100, // Paystack takes the amount in cents
    'currency' => 'KES',
    'reference' => $ref,
    'callback_url' => $site . '/order/complete/?reference=' . rawurlencode($ref),
    'metadata' => [
        'cancel_action' => $site . '/checkout/',
        'custom_fields' => [
            ['display_name' => 'Customer', 'variable_name' => 'customer', 'value' => $name . ' ' . $phone],
            ['display_name' => 'Fulfilment', 'variable_name' => 'fulfilment', 'value' => $fulfilment],
            ['display_name' => 'Items', 'variable_name' => 'items', 'value' => implode(', ', array_map(fn($l) => $l['qty'] . 'x ' . $l['name'], $order['lines']))],
        ],
    ],
]);
if (empty($res['status']) || empty($res['data']['authorization_url'])) {
    kb_fail(502, 'Paystack could not start the payment. Please try again in a moment.');
}
kb_json(200, ['reference' => $ref, 'authorization_url' => $res['data']['authorization_url'], 'total' => $order['total']]);
