<?php
// Called by the order page after Paystack sends the customer back. Confirms the payment with Paystack.
declare(strict_types=1);
require __DIR__ . '/_lib.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') kb_fail(405, 'Use GET.');
$ref = (string)($_GET['reference'] ?? '');
if (!preg_match(KB_REF_RE, $ref)) kb_fail(400, 'Unknown order.');
kb_rate_limit('verify', 60, 600);
$o = kb_load($ref);
if (!$o) kb_fail(404, 'Unknown order.');
if ($o['status'] === 'paid') kb_json(200, kb_public_order($o));
$res = kb_paystack('GET', '/transaction/verify/' . rawurlencode($ref));
$tx = $res['data'] ?? [];
$st = $tx['status'] ?? '';
if ($st === 'success') {
    $o = kb_finalize($ref, $tx);
    if ($o['status'] === 'paid') kb_json(200, kb_public_order($o));
    kb_json(200, ['status' => 'review', 'message' => 'We received a payment that needs a quick check. We will contact you shortly.']);
}
if (in_array($st, ['ongoing', 'pending', 'processing', 'queued', ''], true)) kb_json(200, ['status' => 'pending']);
kb_json(200, ['status' => 'failed', 'message' => 'The payment was not completed, so you have not been charged.']);
