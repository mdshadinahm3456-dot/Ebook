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
  try {
    const res = await callTelegram(tgToken, 'answerCallbackQuery', {
      callback_query_id: callbackQueryId,
      text: String(text || '').slice(0, 190),
      show_alert: showAlert,
    });
    if (!res.ok) {
      console.error(
        '[api/telegram-webhook] answerCallbackQuery failed:',
        res.status,
        res.json?.description || 'unknown_error',
      );
    }
  } catch (err) {
    console.error(
      '[api/telegram-webhook] answerCallbackQuery network error:',
      err instanceof Error ? err.message : 'unknown_error',
    );
  }
}

async function releaseDedupLock(baseSupabaseUrl, sbHeaders, callbackQueryId) {
  if (!callbackQueryId) return;
  try {
    await fetch(
      `${baseSupabaseUrl}/rest/v1/telegram_callback_dedup?callback_query_id=eq.${encodeURIComponent(callbackQueryId)}`,
      {
        method: 'DELETE',
        headers: sbHeaders,
      },
    );
  } catch {
    // Best-effort cleanup so transient errors do not lock future retries
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method Not Allowed' });
  }

  const requiredEnv = {
    TG_TOKEN: typeof process.env.TG_TOKEN === 'string' ? process.env.TG_TOKEN.trim() : '',
    TG_CHAT_ID: typeof process.env.TG_CHAT_ID === 'string' ? process.env.TG_CHAT_ID.trim() : '',
    TG_ADMIN_IDS:
      typeof process.env.TG_ADMIN_IDS === 'string' ? process.env.TG_ADMIN_IDS.trim() : '',
    TG_WEBHOOK_SECRET:
      typeof process.env.TG_WEBHOOK_SECRET === 'string'
        ? process.env.TG_WEBHOOK_SECRET.trim()
        : '',
    SUPABASE_URL:
      typeof process.env.SUPABASE_URL === 'string' ? process.env.SUPABASE_URL.trim() : '',
    SUPABASE_SERVICE_KEY:
      typeof process.env.SUPABASE_SERVICE_KEY === 'string'
        ? process.env.SUPABASE_SERVICE_KEY.trim()
        : '',
  };

  const missingEnvVars = Object.entries(requiredEnv)
    .filter(([, value]) => value.length === 0)
    .map(([key]) => key);

  if (missingEnvVars.length > 0) {
    console.error(
      '[api/telegram-webhook] Missing or empty environment variables:',
      missingEnvVars.join(', '),
    );
    return res.status(503).json({
      ok: false,
      missingEnvVars,
      message: 'Webhook configuration incomplete.',
    });
  }

  const tgToken = requiredEnv.TG_TOKEN;
  const tgChatId = requiredEnv.TG_CHAT_ID;
  const tgAdminIdsRaw = requiredEnv.TG_ADMIN_IDS;
  const tgWebhookSecret = requiredEnv.TG_WEBHOOK_SECRET;
  const supabaseUrl = requiredEnv.SUPABASE_URL;
  const supabaseServiceKey = requiredEnv.SUPABASE_SERVICE_KEY;

  const headerRaw = req.headers['x-telegram-bot-api-secret-token'];
  const headerToken = (Array.isArray(headerRaw) ? headerRaw[0] : headerRaw || '').trim();
  if (!constantTimeEquals(headerToken, tgWebhookSecret)) {
    console.error(
      '[api/telegram-webhook] Unauthorized webhook call: secret token missing or mismatched',
    );
    return res.status(401).json({ ok: false, message: 'Unauthorized' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      console.error('[api/telegram-webhook] Invalid JSON payload');
      return res.status(400).json({ ok: false, message: 'Invalid JSON payload' });
    }
  }
  if (!body || typeof body !== 'object') {
    console.error('[api/telegram-webhook] Empty or non-object payload');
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
    console.error(
      '[api/telegram-webhook] Unauthorized admin callback attempt from ID:',
      Number.isSafeInteger(fromId) ? fromId : 'invalid',
    );
    await answerCallback(
      tgToken,
      callbackQueryId,
      '⛔ আপনি এই অ্যাকশনের জন্য অনুমোদিত নন।',
      true,
    );
    return res.status(200).json({ ok: false, unauthorized: true });
  }

  if (!message || !isExpectedTelegramChat(message.chat, tgChatId)) {
    console.error('[api/telegram-webhook] Callback rejected due to chat ID mismatch');
    await answerCallback(tgToken, callbackQueryId, 'অননুমোদিত চ্যাট সোর্স।', true);
    return res.status(200).json({ ok: false, wrongChat: true });
  }

  const parsedData = /^ord:(PB-\d{6}):(CONFIRM|REJECT|REJECT_YES|REJECT_NO|PROCESSING|DELIVERED)$/.exec(
    data,
  );
  if (!parsedData) {
    console.error('[api/telegram-webhook] Invalid callback_data format received');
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

  let dedupReserved = false;
  let patchSucceeded = false;

  try {
    // 1. Load current order record first (transient lookup failure will not lock dedup)
    const orderRes = await fetch(
      `${baseSupabaseUrl}/rest/v1/orders?order_id=eq.${encodeURIComponent(orderId)}&limit=1`,
      { headers: sbHeaders },
    );
    if (!orderRes.ok) {
      console.error('[api/telegram-webhook] Order lookup failed:', orderId, 'HTTP', orderRes.status);
      await answerCallback(tgToken, callbackQueryId, 'অর্ডার তথ্য লোড করা যায়নি।', true);
      return res.status(502).json({ ok: false, message: 'Order lookup failed' });
    }

    const orderRows = await orderRes.json();
    const order = Array.isArray(orderRows) ? orderRows[0] : null;
    if (!order) {
      console.error('[api/telegram-webhook] Order not found in Supabase:', orderId);
      await answerCallback(tgToken, callbackQueryId, 'অর্ডারটি ডাটাবেসে পাওয়া যায়নি।', true);
      return res.status(200).json({ ok: false, notFound: true });
    }

    if (
      order.telegram_message_id !== null &&
      order.telegram_message_id !== undefined &&
      message.message_id !== undefined &&
      Number(order.telegram_message_id) !== Number(message.message_id)
    ) {
      console.error('[api/telegram-webhook] Message ID mismatch for order:', orderId);
      await answerCallback(tgToken, callbackQueryId, 'মেসেজটি এই অর্ডারের সাথে মিলছে না।', true);
      return res.status(200).json({ ok: false, messageMismatch: true });
    }

    // 2. Persistent duplicate callback lock (after lookup succeeds so transient GET errors never lock retries)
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
      console.error(
        '[api/telegram-webhook] Dedup insert failed for order:',
        orderId,
        'HTTP',
        dedupRes.status,
      );
      await answerCallback(
        tgToken,
        callbackQueryId,
        'ডাটাবেস সাময়িক সমস্যা হয়েছে, আবার চেষ্টা করুন।',
        true,
      );
      return res.status(500).json({ ok: false, message: 'Dedup persistence failed' });
    }

    dedupReserved = true;

    // 3. Validate state transitions
    let transition = null;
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
    } else if (action !== 'REJECT_NO') {
      transition = evaluateOrderTransition(order, action);
      if (!transition.allowed) {
        await answerCallback(tgToken, callbackQueryId, transition.reason, true);
        return res.status(200).json({ ok: false, invalidTransition: true });
      }
    }

    const chatId = message.chat.id;
    const messageId = message.message_id;
    const existingPlainText = message.text || '';

    // 4a. 2-step Reject step 1: Show confirmation buttons without changing order state
    if (action === 'REJECT') {
      const promptHtml = rebuildTelegramOrderMessageHtml(existingPlainText, {
        paymentStatus: order.payment_status,
        orderStatus: order.order_status,
        deliveryStatus: order.delivery_status,
        updatedAt: order.status_updated_at || null,
        adminTelegramId: order.last_admin_telegram_id || null,
        rejectPromptOrderId: orderId,
      });

      const [, editRes] = await Promise.all([
        answerCallback(
          tgToken,
          callbackQueryId,
          'বাতিল করতে CONFIRM REJECTION অথবা ফিরে যেতে CANCEL চাপুন।',
          false,
        ),
        callTelegram(tgToken, 'editMessageText', {
          chat_id: chatId,
          message_id: messageId,
          text: promptHtml,
          parse_mode: 'HTML',
          reply_markup: buildRejectConfirmationKeyboard(orderId),
        }),
      ]);

      if (!editRes.ok) {
        console.error(
          '[api/telegram-webhook] editMessageText failed on REJECT prompt:',
          orderId,
          editRes.json?.description || editRes.status,
        );
      }

      return res.status(200).json({ ok: true, awaitingRejectConfirmation: true });
    }

    // 4b. 2-step Reject cancel: Restore normal inline buttons and status footer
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

      const [, editRes] = await Promise.all([
        answerCallback(tgToken, callbackQueryId, 'বাতিল প্রক্রিয়া স্থগিত করা হয়েছে।', false),
        callTelegram(tgToken, 'editMessageText', {
          chat_id: chatId,
          message_id: messageId,
          text: restoredHtml,
          parse_mode: 'HTML',
          reply_markup: shouldShowButtons
            ? buildOrderInlineKeyboard(orderId)
            : { inline_keyboard: [] },
        }),
      ]);

      if (!editRes.ok) {
        console.error(
          '[api/telegram-webhook] editMessageText failed on REJECT_NO:',
          orderId,
          editRes.json?.description || editRes.status,
        );
      }

      return res.status(200).json({ ok: true, rejectCancelled: true });
    }

    // 5. Atomic compare-and-swap update in Supabase
    const nowIso = new Date().toISOString();
    const orderStatusFilter = order.order_status
      ? `order_status=eq.${encodeURIComponent(String(order.order_status).toUpperCase())}`
      : 'order_status=is.null';
    const paymentStatusFilter = order.payment_status
      ? `payment_status=eq.${encodeURIComponent(String(order.payment_status).toUpperCase())}`
      : 'payment_status=is.null';

    const patchUrl =
      `${baseSupabaseUrl}/rest/v1/orders` +
      `?order_id=eq.${encodeURIComponent(orderId)}` +
      `&${orderStatusFilter}` +
      `&${paymentStatusFilter}`;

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
      console.error(
        '[api/telegram-webhook] Supabase order PATCH failed:',
        orderId,
        action,
        'HTTP',
        patchRes.status,
      );
      await releaseDedupLock(baseSupabaseUrl, sbHeaders, callbackQueryId);
      await answerCallback(
        tgToken,
        callbackQueryId,
        'স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।',
        true,
      );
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

    patchSucceeded = true;

    // 6. Immediately answer callback query (stop loading spinner) while persisting history & updating Telegram UI
    const updatedHtml = rebuildTelegramOrderMessageHtml(existingPlainText, {
      paymentStatus: updatedOrder.payment_status,
      orderStatus: updatedOrder.order_status,
      deliveryStatus: updatedOrder.delivery_status,
      updatedAt: nowIso,
      adminTelegramId: fromId,
    });

    const statusUpdateMessage = [
      `<b>${escapeHtml(transition.notificationTitle)}</b>`,
      `🆔 অর্ডার আইডি: <code>${escapeHtml(orderId)}</code>`,
      `🔄 স্ট্যাটাস: <b>${escapeHtml(transition.previousStatus)}</b> → <b>${escapeHtml(transition.newStatus)}</b>`,
      `💳 Payment Status: <b>${escapeHtml(updatedOrder.payment_status)}</b>`,
      `📦 Delivery Status: <b>${escapeHtml(updatedOrder.delivery_status)}</b>`,
      `👤 Admin ID: <code>${escapeHtml(String(fromId))}</code>`,
      `🕒 সময়: ${escapeHtml(formatStatusTimestamp(nowIso))}`,
    ].join('\n');

    const [, historyOutcome, editOutcome, notifyOutcome] = await Promise.allSettled([
      answerCallback(tgToken, callbackQueryId, transition.notificationTitle, false),
      fetch(`${baseSupabaseUrl}/rest/v1/order_status_history`, {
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
      }),
      callTelegram(tgToken, 'editMessageText', {
        chat_id: chatId,
        message_id: messageId,
        text: updatedHtml,
        parse_mode: 'HTML',
        reply_markup: transition.keepButtons
          ? buildOrderInlineKeyboard(orderId)
          : { inline_keyboard: [] },
      }),
      callTelegram(tgToken, 'sendMessage', {
        chat_id: chatId,
        text: statusUpdateMessage,
        parse_mode: 'HTML',
        reply_to_message_id: messageId,
      }),
    ]);

    if (historyOutcome.status === 'rejected' || !historyOutcome.value?.ok) {
      console.error(
        '[api/telegram-webhook] order_status_history insert failed:',
        orderId,
        historyOutcome.status === 'fulfilled' ? historyOutcome.value?.status : 'network_error',
      );
    }

    if (
      editOutcome.status === 'rejected' ||
      (!editOutcome.value?.ok &&
        !String(editOutcome.value?.json?.description || '').includes('message is not modified'))
    ) {
      console.error(
        '[api/telegram-webhook] editMessageText failed:',
        orderId,
        editOutcome.status === 'fulfilled'
          ? editOutcome.value?.json?.description || editOutcome.value?.status
          : 'network_error',
      );
    }

    if (notifyOutcome.status === 'rejected' || !notifyOutcome.value?.ok) {
      console.error(
        '[api/telegram-webhook] Status notification sendMessage failed:',
        orderId,
        notifyOutcome.status === 'fulfilled'
          ? notifyOutcome.value?.json?.description || notifyOutcome.value?.status
          : 'network_error',
      );
    }

    return res.status(200).json({
      ok: true,
      orderId,
      orderStatus: updatedOrder.order_status,
      paymentStatus: updatedOrder.payment_status,
      deliveryStatus: updatedOrder.delivery_status,
    });
  } catch (err) {
    if (dedupReserved && !patchSucceeded) {
      await releaseDedupLock(baseSupabaseUrl, sbHeaders, callbackQueryId);
    }
    console.error(
      '[api/telegram-webhook] Unhandled error for order:',
      orderId,
      err instanceof Error ? err.message : 'unknown_error',
    );
    await answerCallback(
      tgToken,
      callbackQueryId,
      'সার্ভারে সাময়িক ত্রুটি হয়েছে, আবার চেষ্টা করুন।',
      true,
    );
    return res.status(500).json({ ok: false, message: 'Internal server error' });
  }
}
