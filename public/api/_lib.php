<?php
// Karibu Bunna order backend: shared helpers. Not reachable directly (see api/.htaccess).
declare(strict_types=1);

// Never show PHP errors or versions to visitors; log them instead.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
if (function_exists('header_remove')) header_remove('X-Powered-By');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
set_exception_handler(function (Throwable $e): void {
    error_log('[karibu] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo '{"error":"Something went wrong on our side. Please try again or message us on WhatsApp."}';
});

const KB_REF_RE = '/^KB-[A-Z0-9-]{6,40}$/';
const KB_MAX_BODY = 65536;

function kb_config(): array {
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $path = getenv('KARIBU_CONFIG') ?: dirname(__DIR__, 2) . '/karibu-config.php';
    if (!is_file($path)) kb_fail(503, 'Online payments are not set up yet. Please order on WhatsApp or visit us.');
    $cfg = require $path;
    $cfg += [
        'paystack_api' => 'https://api.paystack.co',
        'orders_dir' => dirname($path) . '/karibu-orders',
        'shop_email' => '',
        'from_email' => '',
        'shop_whatsapp' => '',
        'whatsapp_cloud' => [],
    ];
    return $cfg;
}

function kb_json(int $code, array $body): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function kb_fail(int $code, string $msg): void { kb_json($code, ['error' => $msg]); }

function kb_input(): array {
    $raw = file_get_contents('php://input', false, null, 0, KB_MAX_BODY + 1) ?: '';
    if (strlen($raw) > KB_MAX_BODY) kb_fail(413, 'That request is too large.');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/**
 * Guards every form endpoint the website calls: POST only, JSON only, from our own pages only.
 * A JSON body cannot be sent cross-site without the browser asking first, and the Origin check
 * refuses requests that other websites make in a visitor's name (CSRF).
 */
function kb_guard_post(): void {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') kb_fail(405, 'Use POST.');
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > KB_MAX_BODY) kb_fail(413, 'That request is too large.');
    $type = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
    if (!str_starts_with($type, 'application/json')) kb_fail(415, 'Unsupported request.');
    $site = parse_url((string)kb_config()['site_url'], PHP_URL_HOST);
    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '') {
        $host = parse_url($origin, PHP_URL_HOST);
        if (!$host || strcasecmp(preg_replace('/^www\./i', '', $host), preg_replace('/^www\./i', '', (string)$site)) !== 0) {
            kb_fail(403, 'Request refused.');
        }
    }
    if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') kb_fail(403, 'Request refused.');
}

/** Whole numbers only: "5; DROP", 1.9 or [1] are refused rather than quietly converted. */
function kb_int($v): ?int {
    if (is_int($v)) return $v;
    if (is_string($v) && preg_match('/^\d{1,3}$/', $v)) return (int)$v;
    return null;
}

function kb_str($v, int $max = 200): string {
    $s = is_scalar($v) ? (string)$v : '';
    $s = trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', strip_tags($s)) ?? '');
    return mb_substr($s, 0, $max);
}

function kb_dir(string $sub = ''): string {
    $dir = rtrim(kb_config()['orders_dir'], '/') . ($sub ? '/' . $sub : '');
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) kb_fail(500, 'Storage is not writable.');
    return $dir;
}

function kb_rate_limit(string $bucket, int $max, int $windowSec): void {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
    $dir = kb_dir('rate');
    if (random_int(1, 50) === 1) { // tidy old counters now and then
        foreach (glob($dir . '/*.json') ?: [] as $old) if (filemtime($old) < time() - 86400) @unlink($old);
    }
    $file = $dir . '/' . $bucket . '-' . hash('sha256', $ip) . '.json';
    $now = time();
    $hits = is_file($file) ? (json_decode((string)file_get_contents($file), true) ?: []) : [];
    $hits = array_values(array_filter($hits, fn($t) => $t > $now - $windowSec));
    if (count($hits) >= $max) kb_fail(429, 'Too many attempts. Please wait a few minutes.');
    $hits[] = $now;
    file_put_contents($file, json_encode($hits), LOCK_EX);
}

function kb_catalog(): array {
    $file = __DIR__ . '/catalog.json';
    $cat = is_file($file) ? json_decode((string)file_get_contents($file), true) : null;
    if (!is_array($cat)) kb_fail(500, 'Price list missing.');
    return $cat;
}

/** Prices the order from the published price list. Browser prices are never trusted. */
function kb_price_order(array $lines, string $fulfilment): array {
    $cat = kb_catalog();
    if (empty($cat['orderingOpen'])) kb_fail(409, 'Online ordering is paused right now.');
    $out = [];
    $subtotal = 0;
    foreach (array_slice($lines, 0, 40) as $l) {
        if (!is_array($l)) kb_fail(400, 'Please check the items in your order.');
        $kind = kb_str($l['kind'] ?? '', 10);
        $id = kb_str($l['id'] ?? '', 80);
        $variant = kb_str($l['variant'] ?? '', 120);
        $qty = kb_int($l['qty'] ?? null);
        if ($qty === null || $qty < 1 || $qty > 20) kb_fail(400, 'Please check the quantities in your order.');
        if ($kind === 'menu') {
            $item = $cat['menu'][$id] ?? null;
            if (!$item || empty($item['available'])) kb_fail(409, 'Something in your order is no longer available. Please refresh the menu.');
            $unit = (int)$item['price'];
            $name = $item['name'];
            $variant = '';
        } elseif ($kind === 'coffee') {
            $item = $cat['coffee'][$id] ?? null;
            if (!$item || empty($item['available'])) kb_fail(409, 'That coffee is sold out. Please refresh the page.');
            [$size, $grind] = array_map('trim', explode('·', $variant, 2) + [1 => '']);
            if (!isset($item['sizes'][$size]) || !in_array($grind, $item['grinds'], true)) kb_fail(400, 'Please choose a size and grind again.');
            $unit = (int)$item['sizes'][$size];
            $name = $item['name'];
            $variant = $size . ' · ' . $grind;
        } else {
            kb_fail(400, 'Unknown item in your order.');
        }
        $amount = $unit * $qty;
        $subtotal += $amount;
        $out[] = ['kind' => $kind, 'id' => $id, 'name' => $name, 'variant' => $variant, 'qty' => $qty, 'unit' => $unit, 'amount' => $amount];
    }
    if (!$out) kb_fail(400, 'Your order is empty.');
    $delivery = $fulfilment === 'delivery' ? (int)($cat['deliveryFee'] ?? 0) : 0;
    return ['lines' => $out, 'subtotal' => $subtotal, 'delivery' => $delivery, 'total' => $subtotal + $delivery, 'currency' => $cat['currency'] ?? 'KES'];
}

function kb_paystack(string $method, string $path, ?array $body = null): array {
    $cfg = kb_config();
    $ch = curl_init(rtrim($cfg['paystack_api'], '/') . $path);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $cfg['paystack_secret'], 'Content-Type: application/json', 'Cache-Control: no-cache'],
    ]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $data = is_string($res) ? json_decode($res, true) : null;
    if (!is_array($data)) return ['status' => false, 'message' => 'No answer from Paystack', 'http' => $code];
    $data['http'] = $code;
    return $data;
}

function kb_order_path(string $state, string $ref): string { return kb_dir($state) . '/' . $ref . '.json'; }
function kb_load(string $ref): ?array {
    foreach (['paid', 'pending'] as $state) {
        $f = kb_order_path($state, $ref);
        if (is_file($f)) { $o = json_decode((string)file_get_contents($f), true); if (is_array($o)) return $o; }
    }
    return null;
}

function kb_phone_e164(string $p): string {
    $d = preg_replace('/\D+/', '', $p) ?? '';
    if (str_starts_with($d, '0') && strlen($d) === 10) $d = '254' . substr($d, 1);
    if (strlen($d) === 9 && ($d[0] === '7' || $d[0] === '1')) $d = '254' . $d;
    return $d;
}

function kb_summary_text(array $o): string {
    $lines = array_map(fn($l) => "{$l['qty']} x {$l['name']}" . ($l['variant'] ? " ({$l['variant']})" : '') . " = KES " . number_format($l['amount']), $o['lines']);
    $ful = $o['fulfilment'] === 'delivery' ? "Delivery: {$o['area']}, {$o['address']} (+KES " . number_format($o['delivery']) . ")" : 'Pickup at 38 Muthangari Road';
    return "Order {$o['reference']}\n" . implode("\n", $lines) . "\n{$ful}\nWhen: {$o['when']}\nTotal: KES " . number_format($o['total']) .
        "\nCustomer: {$o['name']}, {$o['phone']}, {$o['email']}" . ($o['notes'] ? "\nNotes: {$o['notes']}" : '');
}

function kb_public_order(array $o): array {
    $cfg = kb_config();
    $wa = null;
    if (!empty($cfg['shop_whatsapp'])) {
        $msg = "Hello Karibu Bunna, this is {$o['name']}. I just paid for order {$o['reference']} (KES " . number_format($o['total']) . ', ' . ($o['fulfilment'] === 'delivery' ? 'delivery' : 'pickup') . ').';
        $wa = 'https://wa.me/' . kb_phone_e164($cfg['shop_whatsapp']) . '?text=' . rawurlencode($msg);
    }
    return [
        'status' => $o['status'], 'reference' => $o['reference'], 'total' => $o['total'], 'fulfilment' => $o['fulfilment'],
        'lines' => array_map(fn($l) => ['name' => $l['name'], 'variant' => $l['variant'], 'qty' => $l['qty'], 'amount' => $l['amount']], $o['lines']),
        'whatsapp_url' => $wa,
    ];
}

/** Marks an order paid once (safe to call from the return page and the webhook at the same time). */
function kb_finalize(string $ref, array $tx): array {
    $lock = fopen(kb_dir('locks') . '/' . $ref . '.lock', 'c');
    flock($lock, LOCK_EX);
    try {
        $paidFile = kb_order_path('paid', $ref);
        if (is_file($paidFile)) return json_decode((string)file_get_contents($paidFile), true);
        $o = kb_load($ref);
        if (!$o) throw new RuntimeException('Unknown order');
        $expected = $o['total'] * 100;
        $ok = ($tx['status'] ?? '') === 'success' && (int)($tx['amount'] ?? -1) === $expected && strtoupper((string)($tx['currency'] ?? '')) === 'KES';
        if (!$ok) {
            $o['status'] = ($tx['status'] ?? '') === 'success' ? 'review' : 'failed';
            $o['paystack_status'] = $tx['status'] ?? 'unknown';
            file_put_contents(kb_order_path('pending', $ref), json_encode($o, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
            if ($o['status'] === 'review') kb_notify_shop("CHECK PAYMENT: amount mismatch on {$ref}", kb_summary_text($o) . "\nPaystack amount: " . ($tx['amount'] ?? '?'));
            return $o;
        }
        $o['status'] = 'paid';
        $o['paid_at'] = gmdate('c');
        $o['paystack_id'] = $tx['id'] ?? null;
        $o['channel'] = $tx['channel'] ?? null;
        file_put_contents($paidFile, json_encode($o, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
        @unlink(kb_order_path('pending', $ref));
        $csv = fopen(kb_dir() . '/orders.csv', 'a');
        fputcsv($csv, [$o['paid_at'], $ref, $o['name'], $o['phone'], $o['email'], $o['fulfilment'], $o['total'], $o['channel']]);
        fclose($csv);
        kb_notify_shop("New order {$ref}: KES " . number_format($o['total']) . " ({$o['fulfilment']})", kb_summary_text($o));
        kb_notify_customer($o);
        kb_whatsapp_alert($o);
        return $o;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function kb_mail(string $to, string $subject, string $body, string $replyTo = ''): void {
    $cfg = kb_config();
    if (!$to || !filter_var($to, FILTER_VALIDATE_EMAIL)) return;
    $from = $cfg['from_email'] ?: $cfg['shop_email'];
    $headers = "From: Karibu Bunna <{$from}>\r\nContent-Type: text/plain; charset=UTF-8\r\n";
    if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $headers .= "Reply-To: {$replyTo}\r\n";
    @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers);
}
function kb_notify_shop(string $subject, string $body): void { kb_mail(kb_config()['shop_email'], $subject, $body); }
function kb_notify_customer(array $o): void {
    $body = "Hello {$o['name']},\n\nThank you, your order is in.\n\n" . kb_summary_text($o) .
        "\n\nKaribu Bunna, 38 Muthangari Road, Lavington, Nairobi. Open 24/7.";
    kb_mail($o['email'], "Your Karibu Bunna order {$o['reference']}", $body, kb_config()['shop_email']);
}

/** Optional: automatic WhatsApp alert to the shop via the WhatsApp Business Platform (Cloud API). */
function kb_whatsapp_alert(array $o): void {
    $w = kb_config()['whatsapp_cloud'] ?? [];
    if (empty($w['token']) || empty($w['phone_number_id']) || empty($w['to']) || empty($w['template'])) return;
    $payload = [
        'messaging_product' => 'whatsapp',
        'to' => kb_phone_e164($w['to']),
        'type' => 'template',
        'template' => [
            'name' => $w['template'],
            'language' => ['code' => $w['lang'] ?? 'en'],
            'components' => [[
                'type' => 'body',
                'parameters' => [
                    ['type' => 'text', 'text' => $o['reference']],
                    ['type' => 'text', 'text' => 'KES ' . number_format($o['total'])],
                    ['type' => 'text', 'text' => $o['fulfilment'] === 'delivery' ? 'Delivery: ' . $o['area'] : 'Pickup'],
                    ['type' => 'text', 'text' => $o['name'] . ' ' . $o['phone']],
                ],
            ]],
        ],
    ];
    $ch = curl_init('https://graph.facebook.com/' . ($w['version'] ?? 'v23.0') . '/' . $w['phone_number_id'] . '/messages');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true, CURLOPT_POST => true, CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $w['token'], 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode($payload),
    ]);
    curl_exec($ch);
    curl_close($ch);
}
