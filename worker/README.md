# hsm-telegram-auth

Cloudflare Worker (free tier) that verifies Telegram Login Widget signatures server-side and issues a 7-day signed session for the HSM TECHNOLOGY site.

- Entry point: `telegram-auth.js`
- Deploy: connected to this repository, root directory `/worker`, command `npx wrangler deploy`
- Secret: `TELEGRAM_BOT_TOKEN` is set only in the Cloudflare dashboard. Never commit it.
- Setup guide: `../TELEGRAM_LOGIN.md`
