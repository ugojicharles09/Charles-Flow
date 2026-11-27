export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 px-6 py-12 text-center flex flex-col items-center">
      {Icon && (
        <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-[#101828]">{title}</h3>
      <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 rounded-lg bg-[#3867FF] text-white text-sm font-medium hover:bg-[#2954E0] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3867FF] focus-visible:ring-offset-2"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
