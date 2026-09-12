import { motion } from "framer-motion";

export default function StatCard({ title, value, caption, icon: Icon, tone = "bg-blue-50 text-blue-700" }) {
  return (
    <motion.article whileHover={{ y: -4 }} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-xl hover:shadow-slate-900/5">
      <div className={`grid size-11 place-items-center rounded-xl ${tone}`}><Icon size={21} /></div>
      <p className="mt-5 text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">{value}</p>
      {caption && <p className="mt-2 text-xs text-slate-400">{caption}</p>}
    </motion.article>
  );
}
