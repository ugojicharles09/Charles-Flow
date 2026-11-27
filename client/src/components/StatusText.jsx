import { CheckCircle2, Clock, AlertTriangle, XCircle, Loader2 } from 'lucide-react';

const STATUS_MAP = {
  completed: { label: 'Completed', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
  paid: { label: 'Paid', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
  confirmed: { label: 'Confirmed', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
  active: { label: 'Active', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
  in_stock: { label: 'In stock', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
  service_available: { label: 'Available', color: 'text-slate-700 bg-slate-100 border-slate-200', icon: CheckCircle2 },

  processing: { label: 'Processing', color: 'text-blue-700 bg-blue-50 border-blue-200', icon: Loader2 },
  pending: { label: 'Pending', color: 'text-amber-700 bg-amber-50 border-amber-200', icon: Clock },
  unpaid: { label: 'Unpaid', color: 'text-amber-700 bg-amber-50 border-amber-200', icon: Clock },
  low_stock: { label: 'Low stock', color: 'text-amber-700 bg-amber-50 border-amber-200', icon: AlertTriangle },

  overdue: { label: 'Overdue', color: 'text-red-700 bg-red-50 border-red-200', icon: AlertTriangle },
  cancelled: { label: 'Cancelled', color: 'text-red-700 bg-red-50 border-red-200', icon: XCircle },
  suspended: { label: 'Suspended', color: 'text-red-700 bg-red-50 border-red-200', icon: XCircle },
  out_of_stock: { label: 'Out of stock', color: 'text-red-700 bg-red-50 border-red-200', icon: XCircle },
};

export function StatusText({ status }) {
  const cfg = STATUS_MAP[status] || {
    label: status || 'Unknown',
    color: 'text-slate-700 bg-slate-100 border-slate-200',
    icon: Clock,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${cfg.color}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
}
