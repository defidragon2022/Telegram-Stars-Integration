# Telegram Stars Payment Bot

A simple Node.js bot that accepts **Telegram Stars (⭐)** as payment for digital goods.

---

## Quick Start

### 1. Get a bot token from [@BotFather](https://t.me/BotFather)

```
/newbot
```

### 2. Clone & install

```bash
git clone <your-repo-url>
cd telegram-stars-bot
npm install
```

### 3. Configure your token

Create a `.env` file in the project root:

```env
BOT_TOKEN=your_bot_token_here
```

### 4. Run

```bash
npm start          # production
npm run dev        # auto-reload on file changes
```


---

## Bot Commands

| Command | Description |
|---|---|
| `/start` | Welcome message |
| `/shop` | Browse and buy digital items with Stars |
| `/balance` | Check the bot's Star balance |
| `/transactions` | View last 10 Star transactions |
| `/refund <charge_id>` | Refund a payment by its charge ID |

---

## Shop Items

| Item | Price |
|---|---|
| Send a Tip | ⭐ 1 |
| Premium Sticker Pack | ⭐ 3 |
| VIP Access (7 days) | ⭐ 5 |

---

## Project Structure

```
.
├── bot.js        ← all bot logic
├── .env          ← your secret token (not committed)
├── .gitignore
├── package.json
└── README.md
```

---

## How Stars Payments Work

1. User taps a buy button → bot sends an invoice (`currency: "XTR"`, `provider_token: ""`)
2. Telegram shows the payment dialog → user confirms
3. Telegram sends `pre_checkout_query` → bot approves within 10 seconds
4. Payment completes → bot delivers the item

---

## Notes

- Purchase history is stored **in memory only** — restarts clear it. Use a database for production.
- To issue a refund you need the `telegram_payment_charge_id` from the `successful_payment` event.
- [ ] Add proper error handling and logging
