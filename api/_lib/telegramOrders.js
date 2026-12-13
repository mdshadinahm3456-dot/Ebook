export const ORDER_STATUS_MARKER = '──────────';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildOrderInlineKeyboard(orderId) {
  return {
    inline_keyboard: [
      [
        { text: '🟢 CONFIRM', callback_data: `ord:${orderId}:CONFIRM` },
        { text: '🔴 REJECT', callback_data: `ord:${orderId}:REJECT` },
      ],
      [
        { text: '🔵 PROCESSING', callback_data: `ord:${orderId}:PROCESSING` },
        { text: '🟣 DELIVERED', callback_data: `ord:${orderId}:DELIVERED` },
      ],
    ],
  };
}

export function buildRejectConfirmationKeyboard(orderId) {
  return {
    inline_keyboard: [
      [
        { text: '⚠️ CONFIRM REJECTION', callback_data: `ord:${orderId}:REJECT_YES` },
        { text: '↩️ CANCEL', callback_data: `ord:${orderId}:REJECT_NO` },
      ],
    ],
  };
}

export function formatStatusTimestamp(isoDate) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Dhaka',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function buildStatusFooterHtml({
  paymentStatus,
  orderStatus,
  deliveryStatus,
  updatedAt,
  adminTelegramId,
  rejectPromptOrderId,
}) {
  const lines = [
    ORDER_STATUS_MARKER,
    `📌 Payment Status: <b>${escapeHtml(paymentStatus || 'PENDING')}</b>`,
    `📌 Order Status: <b>${escapeHtml(orderStatus || 'PENDING')}</b>`,
    `📌 Delivery Status: <b>${escapeHtml(deliveryStatus || 'PENDING')}</b>`,
  ];

  if (updatedAt) {
    lines.push(`🕒 Updated: ${escapeHtml(formatStatusTimestamp(updatedAt))}`);
  }
  if (adminTelegramId) {
    lines.push(`👤 Admin ID: <code>${escapeHtml(String(adminTelegramId))}</code>`);
  }
  if (rejectPromptOrderId) {
    lines.push('');
    lines.push(
      `⚠️ <b>অর্ডার ${escapeHtml(rejectPromptOrderId)} বাতিল (REJECT) করতে নিশ্চিত?</b>`,
    );
  }

  return lines.join('\n');
}

export function rebuildTelegramOrderMessageHtml(existingPlainText, statusFooterOptions) {
  const raw = String(existingPlainText ?? '').trim();
  const markerIndex = raw.indexOf(ORDER_STATUS_MARKER);
  const baseBody = (markerIndex >= 0 ? raw.slice(0, markerIndex) : raw).trim();
  const lines = baseBody.split('\n');

  const formattedBody = lines
    .map((line, index) => {
      const escaped = escapeHtml(line);
      if (index === 0) {
        return `<b>${escaped}</b>`;
      }
      return escaped;
    })
    .join('\n');

  return `${formattedBody}\n\n${buildStatusFooterHtml(statusFooterOptions)}`;
}

export function evaluateOrderTransition(currentOrder, action) {
  const orderStatus = String(currentOrder?.order_status || 'PENDING').toUpperCase();
  const paymentStatus = String(currentOrder?.payment_status || 'PENDING').toUpperCase();
  const legacyStatus = String(currentOrder?.status || 'pending').toLowerCase();

  if (action === 'CONFIRM') {
    if (orderStatus === 'DELIVERED' || orderStatus === 'REJECTED') {
      return {
        allowed: false,
        reason: `এই অর্ডারটি ইতিমধ্যে ${orderStatus} অবস্থায় আছে।`,
      };
    }
    if (paymentStatus === 'VERIFIED' && orderStatus === 'PROCESSING') {
      return {
        allowed: false,
        reason: 'এই অর্ডারের পেমেন্ট আগেই VERIFIED করা হয়েছে।',
      };
    }
    return {
      allowed: true,
      patch: {
        payment_status: 'VERIFIED',
        order_status: 'PROCESSING',
        delivery_status: 'PROCESSING',
        status: 'approved',
      },
      previousStatus: orderStatus,
      newStatus: 'PROCESSING',
      historyAction: 'CONFIRM',
      keepButtons: true,
      notificationTitle: '🟢 অর্ডার পেমেন্ট VERIFIED হয়েছে',
    };
  }

  if (action === 'PROCESSING') {
    if (orderStatus !== 'PENDING') {
      return {
        allowed: false,
        reason:
          orderStatus === 'PROCESSING'
            ? 'এই অর্ডারটি ইতিমধ্যে PROCESSING অবস্থায় আছে।'
            : `এই অর্ডারটি ইতিমধ্যে ${orderStatus} অবস্থায় আছে।`,
      };
    }
    return {
      allowed: true,
      patch: {
        order_status: 'PROCESSING',
        delivery_status: 'PROCESSING',
        status: legacyStatus,
      },
      previousStatus: orderStatus,
      newStatus: 'PROCESSING',
      historyAction: 'PROCESSING',
      keepButtons: true,
      notificationTitle: '🔵 অর্ডার PROCESSING শুরু হয়েছে',
    };
  }

  if (action === 'DELIVERED') {
    if (orderStatus === 'DELIVERED') {
      return {
        allowed: false,
        reason: 'এই অর্ডারটি আগেই DELIVERED হিসেবে চিহ্নিত হয়েছে।',
      };
    }
    if (orderStatus === 'REJECTED') {
      return {
        allowed: false,
        reason: 'বাতিল হওয়া অর্ডার DELIVERED করা যাবে না।',
      };
    }
    return {
      allowed: true,
      patch: {
        order_status: 'DELIVERED',
        delivery_status: 'DELIVERED',
        status: legacyStatus,
      },
      previousStatus: orderStatus,
      newStatus: 'DELIVERED',
      historyAction: 'DELIVERED',
      keepButtons: false,
      notificationTitle: '🟣 অর্ডার DELIVERED সম্পন্ন হয়েছে',
    };
  }

  if (action === 'REJECT_YES') {
    if (orderStatus === 'DELIVERED') {
      return {
        allowed: false,
        reason: 'DELIVERED হওয়া অর্ডার REJECT করা যাবে না।',
      };
    }
    if (orderStatus === 'REJECTED') {
      return {
        allowed: false,
        reason: 'এই অর্ডারটি আগেই REJECTED হয়েছে।',
      };
    }
    return {
      allowed: true,
      patch: {
        payment_status: paymentStatus === 'VERIFIED' ? 'VERIFIED' : 'REJECTED',
        order_status: 'REJECTED',
        delivery_status: 'CANCELLED',
        status: 'rejected',
      },
      previousStatus: orderStatus,
      newStatus: 'REJECTED',
      historyAction: 'REJECT_CONFIRM',
      keepButtons: false,
      notificationTitle: '🔴 অর্ডার REJECTED হয়েছে',
    };
  }

  return {
    allowed: false,
    reason: 'অবৈধ অ্যাকশন।',
  };
}
