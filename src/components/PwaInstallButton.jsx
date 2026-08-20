import { Download, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

export default function PwaInstallButton() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

  useEffect(() => {
    const capture = (event) => { event.preventDefault(); setPrompt(event); };
    const complete = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", complete);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", complete);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (prompt) {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result.outcome === "accepted") setPrompt(null);
      return;
    }
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    window.alert(isIos
      ? "Trên iPhone/iPad: mở nút Chia sẻ của Safari → chọn ‘Thêm vào Màn hình chính’."
      : "Mở menu của Chrome/Edge → chọn ‘Cài đặt ứng dụng’ hoặc ‘Thêm vào màn hình chính’. Tính năng cài đặt cần trang HTTPS sau khi deploy Render.");
  };

  return <button type="button" onClick={install} className="mb-3 flex w-full items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-left text-sm font-bold text-blue-700 hover:bg-blue-100"><span className="grid size-8 place-items-center rounded-lg bg-white"><Smartphone size={17} /></span><span className="min-w-0 flex-1">Cài ứng dụng điện thoại<span className="block text-[10px] font-medium text-blue-500">PWA dùng chung dữ liệu cloud</span></span><Download size={16} /></button>;
}
