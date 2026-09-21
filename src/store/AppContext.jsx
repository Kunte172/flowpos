import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { createCartLine, refreshCartLine, roundQuantity, switchCartLineUnit } from "../utils/units";

const AppContext = createContext(null);
const emptyTotals = { revenue: 0, orderCount: 0, lowStock: 0, customers: 0, revenueData: Array(12).fill(0) };
const emptyPaymentSettings = { bankId: "", bankName: "BIDV", accountNo: "", accountName: "", template: "compact2", configured: false };

export function AppProvider({ children }) {
  const { user, can } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [paymentSettings, setPaymentSettings] = useState(emptyPaymentSettings);
  const [totals, setTotals] = useState(emptyTotals);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slowLoading, setSlowLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const requests = [apiFetch("/api/dashboard")];
      const keys = ["dashboard"];

      if (can(PERMISSIONS.POS_USE) || can(PERMISSIONS.INVENTORY_VIEW) || can(PERMISSIONS.REPORTS_VIEW)) {
        requests.push(apiFetch("/api/products")); keys.push("products");
      }
      if (can(PERMISSIONS.ORDERS_VIEW)) {
        requests.push(apiFetch("/api/orders")); keys.push("orders");
      }
      if (can(PERMISSIONS.CUSTOMERS_VIEW)) {
        requests.push(apiFetch("/api/customers")); keys.push("customers");
      }
      if (can(PERMISSIONS.POS_USE) || can(PERMISSIONS.ORDERS_VIEW) || can(PERMISSIONS.PAYMENT_SETTINGS_MANAGE)) {
        requests.push(apiFetch("/api/payment-settings")); keys.push("paymentSettings");
      }

      const values = await Promise.all(requests);
      const data = Object.fromEntries(keys.map((key, index) => [key, values[index]]));
      setTotals(data.dashboard.totals);
      setProducts(data.products?.products || data.dashboard.lowProducts || []);
      setOrders(data.orders?.orders || data.dashboard.recentOrders || []);
      setCustomers(data.customers?.customers || []);
      setPaymentSettings(data.paymentSettings?.settings || emptyPaymentSettings);
    } catch (requestError) {
      setError(requestError.message || "Không tải được dữ liệu cửa hàng.");
    } finally {
      setLoading(false);
    }
  }, [can, user.id]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!loading) {
      setSlowLoading(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setSlowLoading(true), 8_000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  const addToCart = (product) => {
    setCart((current) => {
      const found = current.find((item) => item.id === product.id);
      if (found) {
        return current.map((item) => item.id === product.id
          ? { ...item, quantity: roundQuantity(Math.min(Number(item.quantity) + 1, Number(item.stock))) }
          : item);
      }
      return [...current, createCartLine(product)];
    });
  };

  const changeQuantity = (id, delta) => {
    setCart((current) => current
      .map((item) => item.id === id
        ? { ...item, quantity: roundQuantity(Math.max(0, Math.min(Number(item.stock), Number(item.quantity) + Number(delta)))) }
        : item)
      .filter((item) => item.quantity > 0));
  };

  const changeCartUnit = (id, unit) => {
    setCart((current) => current.map((item) => item.id === id ? switchCartLineUnit(item, unit) : item));
  };

  const checkout = async ({ requestKey, customer, customerId, customerPhone, channel = "Tại quầy", payment = "QR ngân hàng", discountType = "NONE", discountValue = 0, itemDiscounts = [] }) => {
    if (!cart.length) return null;
    const discountByProduct = new Map(itemDiscounts.map((item) => [item.productId, item]));
    const { order } = await apiFetch("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        requestKey,
        customer: customer || "Khách lẻ",
        customerId: customerId || null,
        customerPhone: customerPhone || null,
        channel,
        payment,
        discountType,
        discountValue,
        items: cart.map((item) => {
          const discount = discountByProduct.get(item.id) || { discountType: "NONE", discountValue: 0 };
          return {
            productId: item.id,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: discount.unitPrice,
            priceReference: discount.priceReference,
            discountType: discount.discountType,
            discountValue: discount.discountValue,
          };
        }),
      }),
    });
    setCart([]);
    await loadData();
    return order;
  };

  const updateOrderStatus = async (id, status) => {
    await apiFetch(`/api/orders/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    await loadData();
  };

  const deleteOrder = async (id) => {
    await apiFetch(`/api/orders/${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadData();
  };

  const refreshDashboard = async () => {
    const dashboard = await apiFetch("/api/dashboard");
    setTotals(dashboard.totals);
  };

  const receiveStock = async (input) => {
    const result = await apiFetch("/api/stock-receipts", {
      method: "POST",
      body: JSON.stringify(input),
    });
    await loadData();
    return result.summary;
  };

  const updatePaymentSettings = async (input) => {
    const { settings } = await apiFetch("/api/payment-settings", { method: "PATCH", body: JSON.stringify(input) });
    setPaymentSettings(settings);
    return settings;
  };

  const createProduct = async (input) => {
    const { product } = await apiFetch("/api/products", {
      method: "POST",
      body: JSON.stringify(input),
    });
    setProducts((current) => [...current, product].sort((a, b) => a.name.localeCompare(b.name, "vi")));
    await refreshDashboard();
    return product;
  };

  const updateProduct = async (id, input) => {
    const { product } = await apiFetch(`/api/products/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
    setProducts((current) => current.map((item) => item.id === id ? product : item));
    setCart((current) => current
      .map((item) => item.id === id ? refreshCartLine(item, product) : item)
      .filter((item) => item.quantity > 0 && item.isForSale !== false));
    await refreshDashboard();
    return product;
  };

  const deleteProduct = async (id) => {
    await apiFetch(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
    setProducts((current) => current.filter((item) => item.id !== id));
    setCart((current) => current.filter((item) => item.id !== id));
    await refreshDashboard();
  };

  const restoreProduct = async (id) => {
    const { product } = await apiFetch(`/api/products/${encodeURIComponent(id)}/restore`, { method: "POST" });
    setProducts((current) => [...current.filter((item) => item.id !== id), product].sort((a, b) => a.name.localeCompare(b.name, "vi")));
    await refreshDashboard();
    return product;
  };

  const importProducts = async (items) => {
    const data = await apiFetch("/api/products/import", {
      method: "POST",
      body: JSON.stringify({ products: items }),
    });
    await loadData();
    return data.summary;
  };

  const createCustomer = async (input) => {
    const { customer } = await apiFetch("/api/customers", { method: "POST", body: JSON.stringify(input) });
    setCustomers((current) => [customer, ...current]);
    return customer;
  };

  const updateCustomer = async (id, input) => {
    const { customer } = await apiFetch(`/api/customers/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
    setCustomers((current) => current.map((item) => item.id === id ? customer : item));
    return customer;
  };

  const deleteCustomer = async (id) => {
    await apiFetch(`/api/customers/${encodeURIComponent(id)}`, { method: "DELETE" });
    setCustomers((current) => current.filter((item) => item.id !== id));
    await refreshDashboard();
  };

  const restoreCustomer = async (id) => {
    const { customer } = await apiFetch(`/api/customers/${encodeURIComponent(id)}/restore`, { method: "POST" });
    setCustomers((current) => [customer, ...current.filter((item) => item.id !== id)]);
    await refreshDashboard();
    return customer;
  };

  const saveEInvoiceDraft = async (code, input) => {
    const { order } = await apiFetch(`/api/orders/${encodeURIComponent(code)}/e-invoice-draft`, { method: "PATCH", body: JSON.stringify(input) });
    setOrders((current) => current.map((item) => item.id === code ? order : item));
    return order;
  };

  const value = useMemo(() => ({
    products, orders, customers, paymentSettings, cart, totals, loading, slowLoading, error,
    refresh: loadData, addToCart, changeQuantity, changeCartUnit, checkout, updateOrderStatus, deleteOrder,
    receiveStock, updatePaymentSettings, createProduct, updateProduct, deleteProduct, restoreProduct, importProducts,
    createCustomer, updateCustomer, deleteCustomer, restoreCustomer, saveEInvoiceDraft,
  }), [products, orders, customers, paymentSettings, cart, totals, loading, slowLoading, error, loadData]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp phải được đặt bên trong AppProvider");
  return value;
};
