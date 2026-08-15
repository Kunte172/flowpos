export function publicOrder(order) {
  return {
    id: order.code,
    customer: order.customerName,
    subtotal: order.subtotal || order.total,
    discountType: order.discountType || "NONE",
    discountValue: order.discountValue || 0,
    discountAmount: order.discountAmount || 0,
    total: order.total,
    channel: order.channel,
    payment: order.payment,
    status: order.status,
    createdAt: order.createdAt,
    items: order.items?.map((item) => ({
      id: item.productId,
      name: item.productName,
      purchasePrice: item.purchasePrice,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.subtotal ?? item.price * item.quantity,
    })),
  };
}
