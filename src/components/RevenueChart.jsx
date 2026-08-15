import { motion } from "framer-motion";

export default function RevenueChart({ data = [] }) {
  const values = data.length === 12 ? data : Array(12).fill(0);
  const max = Math.max(...values, 1);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div><h2 className="font-extrabold text-slate-950">Doanh thu bán hàng</h2><p className="mt-1 text-sm text-slate-500">Dữ liệu thực tế theo 12 tháng trong năm</p></div>
      <div className="mt-6 flex h-64 items-end gap-2 sm:gap-3">
        {values.map((value, index) => (
          <div key={index} className="group flex h-full flex-1 flex-col justify-end gap-2">
            <div className="relative flex flex-1 items-end rounded-lg bg-slate-50">
              <motion.div
                initial={{ scaleY: 0, opacity: 0 }} whileInView={{ scaleY: 1, opacity: 1 }} viewport={{ once: true }}
                transition={{ delay: index * 0.04, duration: 0.5 }}
                style={{ height: `${Math.max(value > 0 ? 6 : 1, (value / max) * 100)}%`, transformOrigin: "bottom" }}
                title={`${value.toLocaleString("vi-VN")} ₫`}
                className={`w-full rounded-lg ${index === 10 ? "bg-amber-400" : "bg-blue-500 group-hover:bg-blue-600"}`}
              />
            </div>
            <span className="text-center text-[10px] text-slate-400">T{index + 1}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
