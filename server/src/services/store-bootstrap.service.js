import { defaultCustomers } from "../data/default-store.js";

export async function bootstrapStore(storeId, db) {
  const customerCount = await db.customer.count({ where: { storeId } });

  if (customerCount === 0) {
    await db.customer.createMany({ data: defaultCustomers.map((customer) => ({ ...customer, storeId })) });
  }
}
