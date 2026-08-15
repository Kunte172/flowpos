import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";

const server = app.listen(env.PORT, () => {
  console.log(`FlowPOS API đang chạy tại http://localhost:${env.PORT}`);
});

async function shutdown(signal) {
  console.log(`\nNhận ${signal}, đang dừng máy chủ...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
