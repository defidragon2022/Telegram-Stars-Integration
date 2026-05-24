

require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");

// ──────────────────────────────────────────────
// Config
// ──────────────────────────────────────────────
const TOKEN = process.env.BOT_TOKEN;
if (!TOKEN) {
  console.error("ERROR: BOT_TOKEN is missing in .env");
  process.exit(1);
}


const bot = new TelegramBot(TOKEN, { polling: true });

// ──────────────────────────────────────────────
// Product catalogue (digital goods / services)
// ──────────────────────────────────────────────
const PRODUCTS = {
  tip: {
    id: "tip",
    title: "Send a Tip ⭐",
    description: "Send a small tip to support this bot.",
    payload: "PRODUCT_TIP",
    starPrice: 1,
  },
  premium_sticker: {
    id: "premium_sticker",
    title: "Premium Sticker Pack 🎨",
    description: "Unlock an exclusive animated sticker pack.",
    payload: "PRODUCT_STICKER_PACK",
    starPrice: 3,
  },
  vip_access: {
    id: "vip_access",
    title: "VIP Access 👑",
    description: "7 days of VIP features inside this bot.",
    payload: "PRODUCT_VIP_7D",
    starPrice: 5,
  },
};


const purchaseLog = []; 


function shopKeyboard() {
  return {
    inline_keyboard: [
      [
        {
          text: `Send a Tip – ⭐ ${PRODUCTS.tip.starPrice}`,
          callback_data: `buy:tip`,
        },
      ],
      [
        {
          text: `Premium Sticker Pack – ⭐ ${PRODUCTS.premium_sticker.starPrice}`,
          callback_data: `buy:premium_sticker`,
        },
      ],
      [
        {
          text: `VIP Access (7d) – ⭐ ${PRODUCTS.vip_access.starPrice}`,
          callback_data: `buy:vip_access`,
        },
      ],
      [{ text: "💰 My purchases", callback_data: "my_purchases" }],
    ],
  };
}

// ──────────────────────────────────────────────
// /start
// ──────────────────────────────────────────────
bot.onText(/\/start/, (msg) => {
  const name = msg.from.first_name || "there";
  bot.sendMessage(
    msg.chat.id,
    `👋 Hello, ${name}!\n\n` +
      `This bot demonstrates how *Telegram Stars (⭐)* work as a payment method.\n\n` +
      `Available commands:\n` +
      `• /shop – browse and buy digital goods with Stars\n` +
      `• /balance – check this bot's Star balance\n` +
      `• /transactions – view recent Star transactions\n` +
      `• /help – show this message again`,
    { parse_mode: "Markdown" }
  );
});

bot.onText(/\/help/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    `*Telegram Stars Payment Bot*\n\n` +
      `Commands:\n` +
      `/shop – browse the digital store\n` +
      `/balance – bot's current Star balance\n` +
      `/transactions – recent transactions\n\n` +
      `*How it works:*\n` +
      `1. Open /shop and pick an item\n` +
      `2. Confirm the ⭐ payment in Telegram\n` +
      `3. Receive your digital good instantly`,
    { parse_mode: "Markdown" }
  );
});

// ──────────────────────────────────────────────
// /shop  – show the product catalogue
// ──────────────────────────────────────────────
bot.onText(/\/shop/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    `🛍️ *Digital Store*\n\nAll items are paid with Telegram Stars (⭐).\nChoose what you'd like to buy:`,
    { parse_mode: "Markdown", reply_markup: shopKeyboard() }
  );
});


bot.on("callback_query", async (query) => {
  const { data, message, from } = query;
  const chatId = message.chat.id;


  if (data.startsWith("buy:")) {
    const productId = data.split(":")[1];
    const product = PRODUCTS[productId];
    if (!product) {
      return bot.answerCallbackQuery(query.id, { text: "Product not found." });
    }

    await bot.answerCallbackQuery(query.id);

  
    await bot.sendInvoice(
      chatId,
      product.title,        
      product.description,   
      product.payload,       
      "",                    
      "XTR",                 
      [{ label: product.title, amount: product.starPrice }] 
    );
    return;
  }

 
  if (data === "my_purchases") {
    await bot.answerCallbackQuery(query.id);
    const userPurchases = purchaseLog.filter((p) => p.userId === from.id);
    if (userPurchases.length === 0) {
      return bot.sendMessage(chatId, "You haven't made any purchases yet.");
    }
    const lines = userPurchases.map(
      (p) =>
        `• ${p.product} — ⭐ ${p.stars} — ${new Date(p.date).toLocaleString()}`
    );
    return bot.sendMessage(
      chatId,
      `📦 *Your purchases:*\n\n${lines.join("\n")}`,
      { parse_mode: "Markdown" }
    );
  }
});

bot.on("pre_checkout_query", (query) => {
  const { id, invoice_payload, total_amount, currency, from } = query;

  console.log(
    `[PRE-CHECKOUT] user=${from.id} payload=${invoice_payload} amount=${total_amount} ${currency}`
  );
  const knownPayloads = Object.values(PRODUCTS).map((p) => p.payload);
  const isValid = knownPayloads.includes(invoice_payload);

  if (!isValid) {
    return bot.answerPreCheckoutQuery(id, false, {
      error_message: "Unknown product. Please try again.",
    });
  }
  bot.answerPreCheckoutQuery(id, true);
});


bot.on("message", (msg) => {
  if (!msg.successful_payment) return;

  const {
    currency,
    total_amount,         
    invoice_payload,
    telegram_payment_charge_id,  
    provider_payment_charge_id,
  } = msg.successful_payment;

  const userId = msg.from.id;
  const chatId = msg.chat.id;

  console.log(
    `[PAYMENT] user=${userId} stars=${total_amount} payload=${invoice_payload} chargeId=${telegram_payment_charge_id}`
  );

  purchaseLog.push({
    userId,
    product: invoice_payload,
    stars: total_amount,
    chargeId: telegram_payment_charge_id,
    date: Date.now(),
  });

  let deliveryMessage = "";

  switch (invoice_payload) {
    case "PRODUCT_TIP":
      deliveryMessage =
        "💙 Thank you for your tip! Your support is greatly appreciated.";
      break;

    case "PRODUCT_STICKER_PACK":
      deliveryMessage =
        "🎨 *Premium Sticker Pack unlocked!*\n\n" +
        "Here's your exclusive sticker pack link:\n" +
        "`https://t.me/addstickers/YourPackName`\n\n" +
        "_(Replace with a real sticker set link in production)_";
      break;

    case "PRODUCT_VIP_7D":
      deliveryMessage =
        "👑 *VIP Access activated for 7 days!*\n\n" +
        "You now have access to all premium features.\n" +
        "Enjoy the VIP experience! 🎉";
      break;

    default:
      deliveryMessage = "✅ Payment received! Thank you.";
  }

  bot.sendMessage(
    chatId,
    `✅ *Payment successful!*\n\n` +
      `You paid ⭐ ${total_amount} Stars.\n` +
      `Charge ID: \`${telegram_payment_charge_id}\`\n\n` +
      deliveryMessage,
    { parse_mode: "Markdown" }
  );
});


bot.onText(/\/balance/, async (msg) => {
  try {
    const balance = await bot.getMyStarBalance();
    bot.sendMessage(
      msg.chat.id,
      `💰 *Bot Star Balance*\n\n⭐ ${balance.amount} Stars`,
      { parse_mode: "Markdown" }
    );
  } catch (err) {
    console.error("[BALANCE ERROR]", err.message);
    bot.sendMessage(msg.chat.id, "❌ Could not fetch balance. " + err.message);
  }
});


bot.onText(/\/transactions/, async (msg) => {
  try {
    const result = await bot.getStarTransactions({ limit: 10 });
    const txs = result.transactions;

    if (!txs || txs.length === 0) {
      return bot.sendMessage(msg.chat.id, "No transactions found.");
    }

    const lines = txs.map((tx) => {
      const date = new Date(tx.date * 1000).toLocaleString();
      const direction = tx.source ? "📥 IN" : "📤 OUT";
      const partner = tx.source
        ? tx.source.type
        : tx.receiver
        ? tx.receiver.type
        : "unknown";
      return `${direction} ⭐ ${tx.amount} — ${partner} — ${date}`;
    });

    bot.sendMessage(
      msg.chat.id,
      `📊 *Recent Star Transactions* (last 10)\n\n${lines.join("\n")}`,
      { parse_mode: "Markdown" }
    );
  } catch (err) {
    console.error("[TRANSACTIONS ERROR]", err.message);
    bot.sendMessage(
      msg.chat.id,
      "❌ Could not fetch transactions. " + err.message
    );
  }
});


bot.onText(/\/refund (.+)/, async (msg, match) => {
  const chargeId = match[1].trim();
  const userId = msg.from.id;

  const purchase = purchaseLog.find(
    (p) => p.chargeId === chargeId && p.userId === userId
  );

  if (!purchase) {
    return bot.sendMessage(
      msg.chat.id,
      "❌ No purchase found with that charge ID for your account."
    );
  }

  try {
    await bot.refundStarPayment(userId, chargeId);

    const idx = purchaseLog.indexOf(purchase);
    purchaseLog.splice(idx, 1);

    bot.sendMessage(
      msg.chat.id,
      `✅ Refund successful!\n\n` +
        `⭐ ${purchase.stars} Stars have been returned to your Telegram balance.`
    );
  } catch (err) {
    console.error("[REFUND ERROR]", err.message);
    bot.sendMessage(msg.chat.id, "❌ Refund failed: " + err.message);
  }
});

bot.on("polling_error", (err) => {
  console.error("[POLLING ERROR]", err.message);
});

bot.on("error", (err) => {
  console.error("[BOT ERROR]", err.message);
});

console.log("🤖 Telegram Stars bot is running...");
console.log("Commands: /start, /shop, /balance, /transactions, /refund");
