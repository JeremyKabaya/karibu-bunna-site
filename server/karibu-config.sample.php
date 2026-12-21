<?php
// Copy this file to your hosting HOME folder (one level ABOVE public_html), named karibu-config.php.
// It holds secrets, so it must never sit inside public_html or in GitHub.
return [
    // Paystack > Settings > API Keys & Webhooks. Use sk_test_... until the client approves going live.
    'paystack_secret' => 'sk_test_REPLACE_ME',
    'site_url' => 'https://YOUR-DOMAIN',
    // Where order and quote emails go, and the sender (create this mailbox in cPanel > Email Accounts).
    'shop_email' => 'orders@YOUR-DOMAIN',
    'from_email' => 'orders@YOUR-DOMAIN',
    // The shop's WhatsApp number, e.g. 2547XXXXXXXX. Customers get a one-tap "send my order" button.
    'shop_whatsapp' => '',
    // Optional, later: automatic WhatsApp alerts via the WhatsApp Business Platform (Meta).
    'whatsapp_cloud' => [
        'token' => '', 'phone_number_id' => '', 'to' => '', 'template' => 'order_alert', 'lang' => 'en', 'version' => 'v23.0',
    ],
];
