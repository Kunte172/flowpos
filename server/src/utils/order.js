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
    eInvoice: {
      status: order.eInvoiceStatus || "NONE",
      buyerName: order.eInvoiceBuyerName || "",
      buyerTaxCode: order.eInvoiceBuyerTaxCode || "",
      buyerAddress: order.eInvoiceBuyerAddress || "",
      buyerEmail: order.eInvoiceBuyerEmail || "",
      provider: order.eInvoiceProvider || "",
      reference: order.eInvoiceReference || "",
      lookupCode: order.eInvoiceLookupCode || "",
      issuedAt: order.eInvoiceIssuedAt || null,
    },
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
