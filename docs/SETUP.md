# Karibu Bunna website: setup, go-live and maintenance guide

This is the live version of the approved v3 design: a fast static site (Astro) with online ordering
(Paystack: M-Pesa and cards), a web editor for the menu and prices (Pages CMS), and automatic
deployment to Namecheap whenever the code on GitHub changes.

```
You or Claude Code ──push──▶ GitHub ──GitHub Actions builds──▶ Namecheap (public_html)
Staff in Pages CMS ──save──▶ GitHub ──────────┘
Customer pays on Paystack ──▶ /api/*.php on Namecheap ──▶ email + WhatsApp to the shop
```

---

## 1. Claude Code on Windows

Two options; both need a paid Claude plan.

**Easiest: the Claude desktop app**, which runs Claude Code without the terminal. Download it
for Windows from https://claude.ai/claude-code/desktop-download?platform=win and sign in.

**Terminal (PowerShell):**

1. Install Git for Windows: https://git-scm.com/downloads/win (lets Claude Code use Git Bash).
2. Install Node.js 22 LTS: https://nodejs.org (needed to build and preview the site).
3. Open PowerShell and allow npm to run (Windows blocks it by default; answer **Y**):
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
   ```
4. Install Claude Code (it shows no progress while downloading; wait for the prompt to return):
   ```powershell
   irm https://claude.ai/install.ps1 | iex
   ```
5. **Close PowerShell, open a new window**, and check: `claude --version`
   If it says `claude` is not recognized, add its folder to your PATH, then open a new window again:
   ```powershell
   [Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path", "User") + ";$env:USERPROFILE\.local\bin", "User")
   ```
6. Sign in: run `claude` and follow the browser prompt.

Official guide: https://code.claude.com/docs/en/setup

## 2. Get the project on your computer

Window 1 (the preview keeps running here; stop it with Ctrl+C):

```powershell
git clone https://github.com/<your-account>/karibu-bunna-site.git
cd karibu-bunna-site
npm install
npm run dev
```

Open http://localhost:4321 in your browser.

Window 2 (Claude Code):

```powershell
cd karibu-bunna-site
claude
```

Ask Claude Code for changes in plain words ("add a breakfast section to the menu"), check them
in the preview, then ask Claude Code to "commit and push", or run:

```powershell
git add -A
git commit -m "Add breakfast section"
git push           # the live site updates in about 2–3 minutes
```

## 2b. Every time you come back (after a restart)

1. Open **PowerShell** normally (not "Run as administrator").
2. Go to the project and fetch anything changed elsewhere (Pages CMS edits, other computers):
   ```powershell
   cd karibu-bunna-site
   git pull
   ```
3. Only if `package.json` changed since last time: `npm install`
4. Start the preview (this window stays busy): `npm run dev`, then open http://localhost:4321
5. Open a **second** PowerShell window:
   ```powershell
   cd karibu-bunna-site
   claude --continue     # picks up your last conversation; plain `claude` starts fresh
   ```
6. Ask for the change, check it in the preview, then ask Claude Code to commit and push.
7. Watch **Actions** on GitHub: a green tick means it is live. The run summary has a
   live-site and security check.

If `git pull` says you have local changes that would be overwritten, ask Claude Code:
"commit my local changes, then pull".

### Keep Claude out of the commit history

`.claude/settings.json` in this project turns off the "Co-Authored-By: Claude" line Claude Code
adds to commits. Make sure your own name is set once per computer:

```powershell
git config --global user.name "Your Name"
git config --global user.email "your-github-noreply-address"
```

## 3. GitHub settings (one time)

In the repository: **Settings → Secrets and variables → Actions**

| Type | Name | Value |
|---|---|---|
| Secret | `FTP_SERVER` | Your FTP host from Namecheap, e.g. `ftp.yourdomain.com` |
| Secret | `FTP_USERNAME` | The FTP account from step 4b |
| Secret | `FTP_PASSWORD` | Its password |
| Variable | `SITE_URL` | `https://yourdomain.com` (used for SEO links and the sitemap) |
| Variable (only if needed) | `FTP_SERVER_DIR` | `public_html/` if you use the main cPanel login instead of an FTP account that opens in `public_html` |

Each push to `main` then builds the site and uploads it (see the **Actions** tab for progress).

## 4. Namecheap hosting (one time)

a. **Remove the empty WordPress.** cPanel → Softaculous Apps Installer → WordPress → your
   installation → Remove (tick "remove database"). If it was installed another way, use
   File Manager to empty `public_html`. Nothing is lost: it has no content yet.

b. **FTP account for deployments.** cPanel → FTP Accounts → create e.g. `deploy@yourdomain.com`.
   cPanel pre-fills **Directory** with `public_html/deploy`: clear it and type just `public_html`
   (the domain's Document Root, see cPanel → Domains). The directory can't be changed later.
   Put its details in the GitHub secrets above; `FTP_SERVER_DIR` is then not needed.

c. **SSL.** cPanel → SSL/TLS Status → run AutoSSL for the domain (or install Namecheap's
   PositiveSSL). The site redirects to https automatically.

d. **PHP 8.1 or newer.** cPanel → Select PHP Version → 8.1+ with the `curl` and `mbstring`
   extensions ticked (they usually are).

e. **Private settings file.** Copy `server/karibu-config.sample.php` to your hosting **home
   folder** (the folder that *contains* `public_html`, never inside it), rename it
   `karibu-config.php`, and fill in the Paystack secret key, domain, emails and WhatsApp number.
   Orders are saved next to it in `karibu-orders/` (also outside the public folder).

f. **Order mailbox.** cPanel → Email Accounts → create `orders@yourdomain.com` (used as sender
   and recipient for order emails).

## 5. Paystack (with the client)

1. The client creates a Paystack account for Kenya at https://paystack.com (their business
   details, so payouts go to them).
2. **Settings → API Keys & Webhooks**:
   - copy the **test** secret key (`sk_test_…`) into `karibu-config.php`;
   - set **Webhook URL** to `https://yourdomain.com/api/webhook.php`.
3. Place a test order on the site. In test mode no real money moves.
4. To go live, the client completes Paystack's activation (business documents); then swap in the
   **live** secret key (`sk_live_…`) and turn off the preview banner (see section 6).

Prices are always recalculated on the server from the published price list, so a customer
cannot change what they pay.

## 6. Editing the menu, prices and photos (Pages CMS)

1. Go to https://app.pagescms.org and sign in with GitHub.
2. Open the `karibu-bunna-site` repository.
3. Edit **Café menu**, **Coffee to take home** or **Shop settings**, upload photos, save.
   Each save updates GitHub and the live site redeploys by itself.
4. Invite the client's staff from Pages CMS (they only need an email address).

Settings include: delivery fee, WhatsApp number, "online ordering open", and
"show the preview / sample prices banner" (turn this off at launch).

## 7. WhatsApp

- **Now:** after paying, customers get a one-tap "Send your order on WhatsApp" button that
  opens a chat with the shop's number, with the order reference filled in. The shop also gets
  an email for every paid order.
- **Later (optional):** automatic WhatsApp alerts to the shop through the WhatsApp Business
  Platform (Meta). It needs a verified Meta Business account, a dedicated number and an
  approved message template; then fill in the `whatsapp_cloud` block in `karibu-config.php`.

## 8. Before launch

- [ ] Real menu, prices and photos (replace the samples)
- [ ] Coffee lot details (everything in [BRACKETS])
- [ ] Third origin: the company profile says Tanzania on one page and Rwanda on another
- [ ] Delivery zones and fee; refund policy text on /policies/
- [ ] Confirm whether the injera is 100% teff (the teff section tells gluten-free guests to ask)
- [ ] Photos of people: make sure the guests shown are happy to appear
- [ ] Paystack live key, `SITE_URL` set
- [ ] Turn off **Preview mode** in Shop settings: it removes the banner and lets Google index the site
- [ ] Run https://pagespeed.web.dev on the live domain
