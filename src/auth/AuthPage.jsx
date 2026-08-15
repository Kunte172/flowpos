import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Download, Eye, EyeOff, LockKeyhole, Mail, Store, UserRound, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api/client";
import { detectLegacyDatasets, downloadLegacyJson } from "../components/LegacyDataMigration";
import { useAuth } from "./AuthContext";

const initialForm = { fullName: "", storeName: "", email: "", password: "", confirmPassword: "" };

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(false);
  const legacyDataset = useMemo(() => detectLegacyDatasets()[0] || null, []);
  const isRegister = mode === "register";

  useEffect(() => {
    let active = true;
    apiFetch("/api/auth/registration-status", {}, false)
      .then((data) => { if (active) setRegistrationEnabled(Boolean(data.enabled)); })
      .catch(() => { if (active) setRegistrationEnabled(false); });
    return () => { active = false; };
  }, []);

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setForm(initialForm);
    setError("");
  };

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (isRegister && form.password !== form.confirmPassword) {
      setError("Mật khẩu xác nhận chưa khớp.");
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ fullName: form.fullName, storeName: form.storeName, email: form.email, password: form.password });
      } else {
        await login({ email: form.email, password: form.password });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(37,99,235,.32),transparent_34%),radial-gradient(circle_at_85%_70%,rgba(245,158,11,.18),transparent_30%)]" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-blue-600 shadow-xl shadow-blue-600/30"><Zap size={22} fill="currentColor" /></span>
          <div><strong className="text-xl">FlowPOS</strong><p className="text-xs text-slate-400">Vận hành thông minh</p></div>
        </div>
        <div className="relative max-w-xl">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.22em] text-amber-400">Quản lý cửa hàng trong một nơi</p>
          <h1 className="text-4xl font-black leading-tight xl:text-5xl">Kiểm soát doanh thu, đơn hàng và tồn kho rõ ràng mỗi ngày.</h1>
          <div className="mt-8 grid gap-4 text-sm text-slate-300">
            {["Dữ liệu tách riêng theo từng tài khoản", "Phiên đăng nhập an toàn trên nhiều thiết bị", "Đăng xuất tức thời khi kết thúc ca làm việc"].map((item) => (
              <p key={item} className="flex items-center gap-3"><span className="grid size-6 place-items-center rounded-full bg-emerald-500/15 text-emerald-400"><Check size={14} /></span>{item}</p>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-slate-500">© 2026 FlowPOS. Phần mềm quản lý bán hàng độc lập.</p>
      </section>

      <section className="flex min-h-screen items-center justify-center p-5 sm:p-8">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-600 text-white"><Zap size={20} fill="currentColor" /></span>
            <strong className="text-xl text-slate-950">FlowPOS</strong>
          </div>

          <p className="text-sm font-bold text-blue-600">{isRegister ? "Bắt đầu miễn phí" : "Chào mừng trở lại"}</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{isRegister ? "Tạo tài khoản cửa hàng" : "Đăng nhập FlowPOS"}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{isRegister ? "Thiết lập tài khoản chủ cửa hàng để bắt đầu quản lý." : "Nhập thông tin tài khoản để vào trang quản trị."}</p>

          <div className={`mt-7 grid ${registrationEnabled ? "grid-cols-2" : "grid-cols-1"} rounded-xl bg-slate-200/70 p-1`} role="tablist" aria-label="Chọn hình thức xác thực">
            {[{ id: "login", label: "Đăng nhập" }, ...(registrationEnabled ? [{ id: "register", label: "Đăng ký lần đầu" }] : [])].map((tab) => (
              <button key={tab.id} type="button" role="tab" aria-selected={mode === tab.id} onClick={() => changeMode(tab.id)} className={`rounded-lg px-4 py-2.5 text-sm font-bold transition ${mode === tab.id ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}>{tab.label}</button>
            ))}
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <AnimatePresence initial={false}>
              {isRegister && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid gap-4 sm:grid-cols-2">
                  <Field icon={UserRound} label="Họ và tên" name="fullName" value={form.fullName} onChange={update} placeholder="Nguyễn Văn An" autoComplete="name" required />
                  <Field icon={Store} label="Tên cửa hàng" name="storeName" value={form.storeName} onChange={update} placeholder="Điện Nước An Phát" autoComplete="organization" required />
                </motion.div>
              )}
            </AnimatePresence>

            <Field icon={Mail} label="Email" name="email" type="email" value={form.email} onChange={update} placeholder="chu.shop@example.com" autoComplete="email" required />

            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-700" htmlFor="password">Mật khẩu</label>
              <div className="relative">
                <LockKeyhole size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="password" name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={update} minLength={8} autoComplete={isRegister ? "new-password" : "current-password"} required className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-11 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" placeholder="Tối thiểu 8 ký tự" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"><span>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</span></button>
              </div>
            </div>

            {isRegister && <Field icon={LockKeyhole} label="Xác nhận mật khẩu" name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} placeholder="Nhập lại mật khẩu" autoComplete="new-password" minLength={8} required />}

            {error && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">{error}</p>}

            <button type="submit" disabled={submitting} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? "Đang xử lý..." : isRegister ? "Tạo tài khoản" : "Đăng nhập"}
              {!submitting && <ArrowRight size={18} />}
            </button>
          </form>

          {legacyDataset && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-bold text-amber-900">Đã tìm thấy dữ liệu FlowPOS cũ trên trình duyệt này.</p>
              <p className="mt-1 text-xs leading-5 text-amber-800">Hãy tải bản sao JSON trước khi đăng nhập hoặc chuyển sang tên miền cloud.</p>
              <button type="button" onClick={() => downloadLegacyJson(legacyDataset)} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-bold text-amber-800 shadow-sm">
                <Download size={16} /> Tải dữ liệu cũ thành JSON
              </button>
            </div>
          )}
        </motion.div>
      </section>
    </main>
  );
}

function Field({ icon: Icon, label, name, ...props }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-bold text-slate-700" htmlFor={name}>{label}</label>
      <div className="relative">
        <Icon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input id={name} name={name} {...props} className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
      </div>
    </div>
  );
}
