import crypto from 'node:crypto';
import {
  buildOrderInlineKeyboard,
  buildRejectConfirmationKeyboard,
  escapeHtml,
  evaluateOrderTransition,
  formatStatusTimestamp,
  rebuildTelegramOrderMessageHtml,
} from './_lib/telegramOrders.js';

function constantTimeEquals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
    return false;
  }
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function parseAdminIds(raw) {
  return String(raw ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => /^\d+$/.test(item))
    .map((item) => Number(item))
    .filter((num) => Number.isSafeInteger(num) && num > 0);
}

function isExpectedTelegramChat(messageChat, configuredChatId) {
  if (!messageChat || !configuredChatId) return false;
  const target = String(configuredChatId).trim();
  if (/^-?\d+$/.test(target)) {
    return String(messageChat.id) === target;
  }
  if (target.startsWith('@') && messageChat.username) {
    return (
      String(messageChat.username).toLowerCase() === target.slice(1).toLowerCase()
    );
  }
  return false;
}

async function callTelegram(tgToken, method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${tgToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await response.json().catch(() => null);
  return { ok: response.ok && Boolean(json?.ok), status: response.status, json };
}

async function answerCallback(tgToken, callbackQueryId, text, showAlert = false) {
  if (!callbackQueryId) return;
  await callTelegram(tgToken, 'answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text: String(text || '').slice(0, 190),
    show_alert: showAlert,
  }).catch(() => {});
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method Not Allowed' });
  }

  const tgToken = process.env.TG_TOKEN;
  const tgChatId = process.env.TG_CHAT_ID;
  const tgAdminIdsRaw = process.env.TG_ADMIN_IDS;
  const tgWebhookSecret = process.env.TG_WEBHOOK_SECRET;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

  if (
    !tgToken ||
    !tgChatId ||
    !tgAdminIdsRaw ||
    !tgWebhookSecret ||
    !supabaseUrl ||
    !supabaseServiceKey
  ) {
    return res.status(503).json({ ok: false, message: 'Webhook configuration incomplete.' });
  }

  const headerRaw = req.headers['x-telegram-bot-api-secret-token'];
  const headerToken = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw;
  if (!constantTimeEquals(headerToken, tgWebhookSecret)) {
    return res.status(401).json({ ok: false, message: 'Unauthorized' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, message: 'Invalid JSON payload' });
    }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ ok: false, message: 'Invalid payload' });
  }

  const callbackQuery = body.callback_query;
  if (!callbackQuery || typeof callbackQuery !== 'object') {
    return res.status(200).json({ ok: true, ignored: true });
  }

  const callbackQueryId = String(callbackQuery.id || '');
  const fromId = Number(callbackQuery.from?.id);
  const data = typeof callbackQuery.data === 'string' ? callbackQuery.data : '';
  const message = callbackQuery.message;

  const adminIds = parseAdminIds(tgAdminIdsRaw);
  if (
    !Number.isSafeInteger(fromId) ||
    fromId <= 0 ||
    adminIds.length === 0 ||
    !adminIds.includes(fromId)
  ) {
    await answerCallback(
      tgToken,
      callbackQueryId,
      '⛔ আপনি এই অ্যাকশনের জন্য অনুমোদিত নন।',
      true,
    );
    return res.status(200).json({ ok: false, unauthorized: true });
  }

  if (!message || !isExpectedTelegramChat(message.chat, tgChatId)) {
    await answerCallback(tgToken, callbackQueryId, 'অননুমোদিত চ্যাট সোর্স।', true);
    return res.status(200).json({ ok: false, wrongChat: true });
  }

  const parsedData = /^ord:(PB-\d{6}):(CONFIRM|REJECT|REJECT_YES|REJECT_NO|PROCESSING|DELIVERED)$/.exec(
    data,
  );
  if (!parsedData) {
    await answerCallback(tgToken, callbackQueryId, 'অবৈধ বাটন অ্যাকশন।', true);
    return res.status(200).json({ ok: false, invalidCallbackData: true });
  }

  const [, orderId, action] = parsedData;
  const baseSupabaseUrl = supabaseUrl.replace(/\/$/, '');
  const sbHeaders = {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
    'Content-Type': 'application/json',
  };

  try {
    // 1. Persistent duplicate callback check
    const dedupRes = await fetch(`${baseSupabaseUrl}/rest/v1/telegram_callback_dedup`, {
      method: 'POST',
      headers: {
        ...sbHeaders,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        order_id: orderId,
        action,
        admin_telegram_id: fromId,
        created_at: new Date().toISOString(),
      }),
    });

    if (dedupRes.status === 409) {
      await answerCallback(tgToken, callbackQueryId, 'এই অ্যাকশন ইতিমধ্যে প্রসেস হয়েছে।', false);
      return res.status(200).json({ ok: true, deduplicated: true });
    }

    if (!dedupRes.ok) {
      const errBody = await dedupRes.text().catch(() => '');
      if (errBody.includes('23505')) {
        await answerCallback(tgToken, callbackQueryId, 'এই অ্যাকশন ইতিমধ্যে প্রসেস হয়েছে।', false);
        return res.status(200).json({ ok: true, deduplicated: true });
      }
      await answerCallback(tgToken, callbackQueryId, 'ডাটাবেস সাময়িক সমস্যা হয়েছে।', true);
      return res.status(500).json({ ok: false, message: 'Dedup persistence failed' });
    }

    // 2. Load current order record
    const orderRes = await fetch(
      `${baseSupabaseUrl}/rest/v1/orders?order_id=eq.${encodeURIComponent(orderId)}&limit=1`,
      { headers: sbHeaders },
    );
    if (!orderRes.ok) {
      await answerCallback(tgToken, callbackQueryId, 'অর্ডার তথ্য লোড করা যায়নি।', true);
      return res.status(502).json({ ok: false, message: 'Order lookup failed' });
    }

    const orderRows = await orderRes.json();
    const order = Array.isArray(orderRows) ? orderRows[0] : null;
    if (!order) {
      await answerCallback(tgToken, callbackQueryId, 'অর্ডারটি ডাটাবেসে পাওয়া যায়নি।', true);
      return res.status(200).json({ ok: false, notFound: true });
    }

    if (
      order.telegram_message_id !== null &&
      order.telegram_message_id !== undefined &&
      message.message_id !== undefined &&
      Number(order.telegram_message_id) !== Number(message.message_id)
    ) {
      await answerCallback(tgToken, callbackQueryId, 'মেসেজটি এই অর্ডারের সাথে মিলছে না।', true);
      return res.status(200).json({ ok: false, messageMismatch: true });
    }

    const chatId = message.chat.id;
    const messageId = message.message_id;
    const existingPlainText = message.text || '';

    // 3a. 2-step Reject step 1: Show confirmation buttons without changing order state
    if (action === 'REJECT') {
      if (order.order_status === 'DELIVERED') {
        await answerCallback(
          tgToken,
          callbackQueryId,
          'DELIVERED হওয়া অর্ডার REJECT করা যাবে না।',
          true,
        );
        return res.status(200).json({ ok: false, invalidTransition: true });
      }
      if (order.order_status === 'REJECTED') {
        await answerCallback(tgToken, callbackQueryId, 'এই অর্ডারটি আগেই REJECTED হয়েছে।', true);
        return res.status(200).json({ ok: false, invalidTransition: true });
      }

      const promptHtml = rebuildTelegramOrderMessageHtml(existingPlainText, {
        paymentStatus: order.payment_status,
        orderStatus: order.order_status,
        deliveryStatus: order.delivery_status,
        updatedAt: order.status_updated_at || null,
        adminTelegramId: order.last_admin_telegram_id || null,
        rejectPromptOrderId: orderId,
      });

      await callTelegram(tgToken, 'editMessageText', {
        chat_id: chatId,
        message_id: messageId,
        text: promptHtml,
        parse_mode: 'HTML',
        reply_markup: buildRejectConfirmationKeyboard(orderId),
      });

      await answerCallback(
        tgToken,
        callbackQueryId,
        'বাতিল করতে CONFIRM REJECTION অথবা ফিরে যেতে CANCEL চাপুন।',
        false,
      );
      return res.status(200).json({ ok: true, awaitingRejectConfirmation: true });
    }

    // 3b. 2-step Reject cancel: Restore normal inline buttons and status footer
    if (action === 'REJECT_NO') {
      const restoredHtml = rebuildTelegramOrderMessageHtml(existingPlainText, {
        paymentStatus: order.payment_status,
        orderStatus: order.order_status,
        deliveryStatus: order.delivery_status,
        updatedAt: order.status_updated_at || null,
        adminTelegramId: order.last_admin_telegram_id || null,
      });

      const shouldShowButtons =
        order.order_status === 'PENDING' || order.order_status === 'PROCESSING';

      await callTelegram(tgToken, 'editMessageText', {
        chat_id: chatId,
        message_id: messageId,
        text: restoredHtml,
        parse_mode: 'HTML',
        reply_markup: shouldShowButtons
          ? buildOrderInlineKeyboard(orderId)
          : { inline_keyboard: [] },
      });

      await answerCallback(tgToken, callbackQueryId, 'বাতিল প্রক্রিয়া স্থগিত করা হয়েছে।', false);
      return res.status(200).json({ ok: true, rejectCancelled: true });
    }

    // 4. Evaluate allowed state transitions (CONFIRM, PROCESSING, DELIVERED, REJECT_YES)
    const transition = evaluateOrderTransition(order, action);
    if (!transition.allowed) {
      await answerCallback(tgToken, callbackQueryId, transition.reason, true);
      return res.status(200).json({ ok: false, invalidTransition: true });
    }

    const nowIso = new Date().toISOString();
    const expectedPaymentStatus = String(order.payment_status || 'PENDING').toUpperCase();

    // 5. Atomic compare-and-swap update in Supabase
    const patchUrl =
      `${baseSupabaseUrl}/rest/v1/orders` +
      `?order_id=eq.${encodeURIComponent(orderId)}` +
      `&order_status=eq.${encodeURIComponent(transition.previousStatus)}` +
      `&payment_status=eq.${encodeURIComponent(expectedPaymentStatus)}`;

    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        ...sbHeaders,
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        ...transition.patch,
        status_updated_at: nowIso,
        updated_at: nowIso,
        last_admin_telegram_id: fromId,
      }),
    });

    if (!patchRes.ok) {
      await answerCallback(tgToken, callbackQueryId, 'স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।', true);
      return res.status(502).json({ ok: false, message: 'Order update failed' });
    }

    const patchedRows = await patchRes.json();
    const updatedOrder = Array.isArray(patchedRows) ? patchedRows[0] : null;
    if (!updatedOrder) {
      await answerCallback(
        tgToken,
        callbackQueryId,
        'অর্ডারের স্ট্যাটাস ইতিমধ্যে অন্য অ্যাকশনে আপডেট হয়েছে।',
        false,
      );
      return res.status(200).json({ ok: true, staleTransition: true });
    }

    // 6. Save audit trail in order_status_history
    await fetch(`${baseSupabaseUrl}/rest/v1/order_status_history`, {
      method: 'POST',
      headers: {
        ...sbHeaders,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        order_id: orderId,
        previous_status: transition.previousStatus,
        new_status: transition.newStatus,
        action: transition.historyAction,
        admin_telegram_id: fromId,
        callback_query_id: callbackQueryId,
        created_at: nowIso,
      }),
    }).catch(() => {});

    // 7. Edit original Telegram order message while keeping order details intact
    const updatedHtml = rebuildTelegramOrderMessageHtml(existingPlainText, {
      paymentStatus: updatedOrder.payment_status,
      orderStatus: updatedOrder.order_status,
      deliveryStatus: updatedOrder.delivery_status,
      updatedAt: nowIso,
      adminTelegramId: fromId,
    });

    await callTelegram(tgToken, 'editMessageText', {
      chat_id: chatId,
      message_id: messageId,
      text: updatedHtml,
      parse_mode: 'HTML',
      reply_markup: transition.keepButtons
        ? buildOrderInlineKeyboard(orderId)
        : { inline_keyboard: [] },
    });

    // 8. Send a separate channel status update notification (no PII)
    const statusUpdateMessage = [
      `<b>${escapeHtml(transition.notificationTitle)}</b>`,
      `🆔 অর্ডার আইডি: <code>${escapeHtml(orderId)}</code>`,
      `🔄 স্ট্যাটাস: <b>${escapeHtml(transition.previousStatus)}</b> → <b>${escapeHtml(transition.newStatus)}</b>`,
      `💳 Payment Status: <b>${escapeHtml(updatedOrder.payment_status)}</b>`,
      `📦 Delivery Status: <b>${escapeHtml(updatedOrder.delivery_status)}</b>`,
      `👤 Admin ID: <code>${escapeHtml(String(fromId))}</code>`,
      `🕒 সময়: ${escapeHtml(formatStatusTimestamp(nowIso))}`,
    ].join('\n');

    await callTelegram(tgToken, 'sendMessage', {
      chat_id: chatId,
      text: statusUpdateMessage,
      parse_mode: 'HTML',
      reply_to_message_id: messageId,
    }).catch(() => {});

    await answerCallback(tgToken, callbackQueryId, transition.notificationTitle, false);
    return res.status(200).json({
      ok: true,
      orderId,
      orderStatus: updatedOrder.order_status,
      paymentStatus: updatedOrder.payment_status,
      deliveryStatus: updatedOrder.delivery_status,
    });
  } catch {
    await answerCallback(tgToken, callbackQueryId, 'সার্ভারে সাময়িক ত্রুটি হয়েছে।', true);
    return res.status(500).json({ ok: false, message: 'Internal server error' });
  }
}
