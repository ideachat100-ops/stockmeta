import { STATUS_META, ORDER_FLOW } from "@/lib/utils";
import { Check, X, RotateCcw } from "lucide-react";

/** Horizontal Pending → Delivered progress indicator */
export default function OrderStepper({ status }) {
  const terminal = status === "CANCELLED" || status === "RETURNED";
  const idx = ORDER_FLOW.indexOf(status);
  if (terminal) {
    return (
      <div className={`flex items-center gap-3 rounded-xl p-4 ${status === "CANCELLED" ? "bg-rose-50 text-rose-800" : "bg-slate-100 text-slate-700"}`}>
        {status === "CANCELLED" ? <X /> : <RotateCcw />}
        <div>
          <p className="font-semibold">Order {STATUS_META[status].label.toLowerCase()}</p>
          <p className="text-xs opacity-80">Any deducted stock has been added back to inventory.</p>
        </div>
      </div>
    );
  }
  return (
    <ol className="flex items-start">
      {ORDER_FLOW.map((s, i) => {
        const done = i <= idx;
        const current = i === idx;
        return (
          <li key={s} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${i <= idx ? "bg-emerald-500" : "bg-slate-200"}`} />
            )}
            <span
              className={`relative z-10 grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${
                done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
              } ${current ? "ring-4 ring-emerald-100" : ""}`}
            >
              {done ? <Check size={16} /> : i + 1}
            </span>
            <span className={`mt-2 text-[11px] font-medium sm:text-xs ${done ? "text-slate-900" : "text-slate-400"}`}>{STATUS_META[s].label}</span>
          </li>
        );
      })}
    </ol>
  );
}
