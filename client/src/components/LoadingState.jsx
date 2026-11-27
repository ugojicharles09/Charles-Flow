export function LoadingTableSkeleton({ rows = 5 }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex gap-4">
        <div className="h-3.5 w-32 bg-slate-200/80 rounded animate-pulse" />
        <div className="h-3.5 w-24 bg-slate-200/80 rounded animate-pulse ml-auto" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-5 py-4 flex items-center gap-4">
            <div className="h-4 w-44 bg-slate-100 rounded animate-pulse" />
            <div className="h-4 w-28 bg-slate-100 rounded animate-pulse hidden sm:block" />
            <div className="h-4 w-20 bg-slate-100 rounded animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function LoadingCardsSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-3"
        >
          <div className="h-3.5 w-24 bg-slate-100 rounded animate-pulse" />
          <div className="h-7 w-32 bg-slate-200/80 rounded animate-pulse" />
          <div className="h-3 w-20 bg-slate-100 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}
