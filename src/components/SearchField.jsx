import { Search, X } from "lucide-react";

export default function SearchField({ value, onChange, placeholder = "", ariaLabel = "Tìm kiếm", className = "", inputClassName = "h-10" }) {
  return <label className={`relative block min-w-0 ${className}`}>
    <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
    <input
      type="search"
      autoComplete="off"
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className={`w-full appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm outline-none focus:border-blue-400 [&::-webkit-search-cancel-button]:hidden ${inputClassName}`}
    />
    {value && <button type="button" onClick={() => onChange("")} aria-label={`Xóa nội dung ${ariaLabel.toLowerCase()}`} title="Xóa tìm kiếm" className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={16} /></button>}
  </label>;
}
