export const SALE_COMPLETED_EVENT = "flowpos:sale-completed";

function notificationBody(order) {
  const total = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(order.total || 0);
  return `${order.customer || "Khách lẻ"} · ${total} · ${order.payment}`;
}

export function deviceNotificationPermission() {
  if (!("Notification" in window) || !window.isSecureContext) return "unsupported";
  return window.Notification.permission;
}

export async function requestDeviceNotificationPermission() {
  if (deviceNotificationPermission() === "unsupported") return "unsupported";
  return window.Notification.requestPermission();
}

export async function announceSaleCompleted(order, storeName) {
  const detail = {
    id: order.id,
    customer: order.customer || "Khách lẻ",
    total: order.total || 0,
    payment: order.payment,
    createdAt: order.createdAt || new Date().toISOString(),
  };
  window.dispatchEvent(new CustomEvent(SALE_COMPLETED_EVENT, { detail }));

  if (deviceNotificationPermission() !== "granted") return false;
  const options = {
    body: notificationBody(order),
    icon: "/icons/flowpos-192.png",
    badge: "/icons/flowpos-192.png",
    tag: `flowpos-sale-${order.id}`,
    renotify: false,
    data: { page: "orders", orderId: order.id },
    vibrate: [120, 60, 120],
  };

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(`${storeName || "FlowPOS"}: thanh toán thành công`, options);
      return true;
    }
    new window.Notification(`${storeName || "FlowPOS"}: thanh toán thành công`, options);
    return true;
  } catch {
    return false;
  }
}
