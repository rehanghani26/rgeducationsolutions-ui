import React from "react";
import { Check, ChevronRight } from "lucide-react";

const SettingsCard = ({ icon: Icon, title, stepDone, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center justify-between gap-3.5 rounded-2xl border px-4 py-3.5 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
        stepDone
          ? "border-emerald-500/30 bg-[var(--surface-1)] hover:border-emerald-500/60 hover:bg-emerald-500/[0.04] hover:shadow-md hover:shadow-emerald-500/10"
          : "border-[var(--border-color)] bg-[var(--surface-1)] hover:border-orange-500/50 hover:bg-[var(--surface-2)]/70 hover:shadow-md hover:shadow-orange-500/10"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span
          className={`grid size-11 shrink-0 place-items-center rounded-xl border transition-all duration-200 ${
            stepDone
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-500 group-hover:border-transparent group-hover:bg-emerald-500 group-hover:text-white group-hover:shadow-sm group-hover:shadow-emerald-500/25"
              : "border-[var(--border-color)] bg-[var(--surface-2)] text-orange-500 group-hover:border-transparent group-hover:bg-gradient-to-br group-hover:from-orange-500 group-hover:to-amber-500 group-hover:text-white group-hover:shadow-sm group-hover:shadow-orange-500/25"
          }`}
        >
          <Icon size={20} />
        </span>

        <span
          className={`truncate text-sm font-bold transition-colors duration-200 ${
            stepDone
              ? "text-[var(--text-primary)] group-hover:text-emerald-600 dark:group-hover:text-emerald-400"
              : "text-[var(--text-primary)] group-hover:text-orange-600 dark:group-hover:text-orange-400"
          }`}
          title={title}
        >
          {title}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {stepDone && (
          <span
            className="grid size-5 place-items-center rounded-full bg-emerald-500/15 text-emerald-500"
            title="Configured"
          >
            <Check size={12} strokeWidth={2.75} aria-hidden="true" />
          </span>
        )}
        <ChevronRight
          size={16}
          aria-hidden="true"
          className={`transition-all duration-200 group-hover:translate-x-0.5 ${
            stepDone
              ? "text-emerald-500/70 group-hover:text-emerald-500"
              : "text-[var(--text-secondary)] opacity-60 group-hover:opacity-100 group-hover:text-orange-500"
          }`}
        />
      </div>
    </button>
  );
};

export default SettingsCard;
