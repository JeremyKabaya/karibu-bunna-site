<?php
// Paystack webhook: confirms payments even if the customer closes the page before returning.
// Set this URL in Paystack: Settings > API Keys & Webhooks > Webhook URL = https://YOUR-DOMAIN/api/webhook.php
declare(strict_types=1);
require __DIR__ . '/_lib.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); exit; }
$raw = file_get_contents('php://input', false, null, 0, KB_MAX_BODY + 1) ?: '';
if (strlen($raw) > KB_MAX_BODY) { http_response_code(413); exit; }
$sig = $_SERVER['HTTP_X_PAYSTACK_SIGNATURE'] ?? '';
if (!$sig || !hash_equals(hash_hmac('sha512', $raw, kb_config()['paystack_secret']), $sig)) { http_response_code(401); exit; }
$evt = json_decode($raw, true);
http_response_code(200);
if (($evt['event'] ?? '') === 'charge.success') {
    $ref = (string)($evt['data']['reference'] ?? '');
    if (preg_match(KB_REF_RE, $ref) && kb_load($ref)) {
        // Re-check with Paystack rather than trusting the event body alone.
        $res = kb_paystack('GET', '/transaction/verify/' . rawurlencode($ref));
        if (($res['data']['status'] ?? '') === 'success') kb_finalize($ref, $res['data']);
    }
}
echo 'ok';
