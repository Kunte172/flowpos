import { prisma } from "../src/lib/prisma.js";
import { bootstrapStore } from "../src/services/store-bootstrap.service.js";

try {
  const stores = await prisma.store.findMany({ select: { id: true, name: true } });
  for (const store of stores) {
    await bootstrapStore(store.id, prisma);
    console.log(`Đã kiểm tra dữ liệu khởi tạo cho: ${store.name}`);
  }
} finally {
  await prisma.$disconnect();
}
