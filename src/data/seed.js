export const seedProducts = [
  { id: 1, sku: "PVC-021", name: "Ống PVC Bình Minh Ø21", category: "Ống nước", price: 42000, stock: 124, unit: "cây", minStock: 20 },
  { id: 2, sku: "CDV-025", name: "Dây điện Cadivi 2.5", category: "Điện dân dụng", price: 785000, stock: 38, unit: "cuộn", minStock: 10 },
  { id: 3, sku: "CRD-021", name: "Co ren đồng 21", category: "Phụ kiện", price: 28000, stock: 9, unit: "cái", minStock: 15 },
  { id: 4, sku: "APT-020", name: "Aptomat Panasonic 20A", category: "Điện dân dụng", price: 168000, stock: 42, unit: "cái", minStock: 12 },
  { id: 5, sku: "VLI-304", name: "Vòi lavabo Inox 304", category: "Thiết bị nước", price: 445000, stock: 16, unit: "bộ", minStock: 8 },
  { id: 6, sku: "LED-012", name: "Bóng LED Rạng Đông 12W", category: "Chiếu sáng", price: 79000, stock: 86, unit: "bóng", minStock: 20 },
  { id: 7, sku: "KEO-500", name: "Keo dán ống PVC 500g", category: "Phụ kiện", price: 92000, stock: 7, unit: "hộp", minStock: 15 },
  { id: 8, sku: "OCA-002", name: "Ổ cắm âm tường đôi", category: "Điện dân dụng", price: 116000, stock: 54, unit: "cái", minStock: 16 },
];

export const seedOrders = [
  { id: "HD-10824", customer: "Công ty Minh Phát", total: 4268000, channel: "Tại quầy", status: "Đã thanh toán", createdAt: "2026-08-10T10:42:00+07:00" },
  { id: "HD-10823", customer: "Nguyễn Hoàng Nam", total: 1845000, channel: "Facebook", status: "Đang giao", createdAt: "2026-08-10T10:28:00+07:00" },
  { id: "HD-10822", customer: "Cửa hàng An Khang", total: 7780000, channel: "Website", status: "Đang xử lý", createdAt: "2026-08-10T09:51:00+07:00" },
];

export const seedCustomers = [
  { id: 1, name: "Công ty Minh Phát", phone: "090 532 8821", group: "Khách VIP", spent: 84600000, orders: 42 },
  { id: 2, name: "Điện nước Phúc Gia", phone: "093 818 2506", group: "Đại lý", spent: 62150000, orders: 31 },
  { id: 3, name: "Nguyễn Hoàng Nam", phone: "098 714 2039", group: "Khách lẻ", spent: 12840000, orders: 9 },
];

export const branches = [
  { id: 1, name: "Chi nhánh Quận 7", address: "68 Nguyễn Thị Thập, TP.HCM", revenue: 482500000, stock: 4280 },
  { id: 2, name: "Chi nhánh Thủ Đức", address: "124 Võ Văn Ngân, TP.HCM", revenue: 326800000, stock: 3150 },
  { id: 3, name: "Kho trung tâm", address: "KCN Tân Tạo, Bình Tân, TP.HCM", revenue: 0, stock: 12460 },
];

export const revenueData = [54, 64, 46, 71, 58, 82, 69, 92, 76, 88, 95, 86];
