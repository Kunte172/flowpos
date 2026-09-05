import { Download, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

let installPrompt = null;
const promptListeners = new Set();

function notifyPromptChanged() {
  promptListeners.forEach((listener) => listener(installPrompt));
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    notifyPromptChanged();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    notifyPromptChanged();
  });
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

export default function PwaInstallButton() {
  const [prompt, setPrompt] = useState(installPrompt);
  const [installed, setInstalled] = useState(isStandalone);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const updatePrompt = (nextPrompt) => setPrompt(nextPrompt);
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const updateInstalled = () => setInstalled(isStandalone());
    promptListeners.add(updatePrompt);
    displayMode.addEventListener("change", updateInstalled);
    return () => {
      promptListeners.delete(updatePrompt);
      displayMode.removeEventListener("change", updateInstalled);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (!prompt) {
      setShowHelp((value) => !value);
      return;
    }
    await prompt.prompt();
    await prompt.userChoice;
    installPrompt = null;
    setPrompt(null);
  };

  return <div className="mt-3 rounded-2xl border border-blue-200 bg-blue-50 p-2.5">
    <button type="button" onClick={install} className="flex w-full items-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-left text-xs font-extrabold text-white shadow-sm">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/15"><Download size={16} /></span>
      <span className="min-w-0 flex-1">Cài FlowPOS trên tablet</span>
      <Smartphone size={16} />
    </button>
    {showHelp && <p className="px-1 pb-1 pt-2 text-[11px] font-semibold leading-4 text-blue-800">Mở FlowPOS bằng Chrome, bấm ⋮ rồi chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.</p>}
  </div>;
}
