# Rooh Vastr WhatsApp Worker (Baileys)

Persistent Node.js worker that maintains your WhatsApp Linked Device session (`@whiskeysockets/baileys`), generates real QR codes for `/admin/whatsapp`, dispatches automated messages without `wa.me` redirects, and handles incoming FAQ auto-replies.

## 1. Run Locally (Windows)

```powershell
cd whatsapp-worker
npm install
$env:WHATSAPP_WORKER_SECRET="rooh_vastr_wa_worker_2026"
npm start
```

The worker listens on `http://127.0.0.1:4000`.

## 2. Expose to Vercel via Cloudflare Tunnel (`cloudflared`)

> **Important:** Standard serverless Cloudflare Workers cannot keep a persistent Baileys WebSocket & auth filesystem running 24/7. The standard Cloudflare setup for Baileys is either:
> - **Cloudflare Tunnel (`cloudflared`)** pointing securely to this worker (free, zero VPS cost when running on your PC or home server), or
> - **Cloudflare Containers / Railway / Render / VPS** using the included `Dockerfile`.

### Quick Free Tunnel (Testing)
1. Install `cloudflared` (once):
   ```powershell
   winget install Cloudflare.cloudflared
   ```
2. Start the tunnel in a second terminal:
   ```powershell
   cloudflared tunnel --url http://localhost:4000
   ```
3. Copy the generated `https://xxxx.trycloudflare.com` URL and set it in Vercel (or paste it directly in `/admin/whatsapp` -> Worker Connection Settings):
   - `WHATSAPP_WORKER_URL=https://xxxx.trycloudflare.com`
   - `WHATSAPP_WORKER_SECRET=rooh_vastr_wa_worker_2026`

### Permanent Named Cloudflare Tunnel (Recommended for Custom Domain)
1. `cloudflared tunnel login`
2. `cloudflared tunnel create rooh-whatsapp-bot`
3. `cloudflared tunnel route dns rooh-whatsapp-bot wa-bot.yourdomain.com`
4. `cloudflared tunnel run --url http://localhost:4000 rooh-whatsapp-bot`
5. Set `WHATSAPP_WORKER_URL=https://wa-bot.yourdomain.com` in Vercel Environment Variables.
