import { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

export function CurrencySwitcher({ compact = false, showWorkspaceSave = true }) {
  const {
    currencies,
    displayCurrency,
    setDisplayCurrency,
    currencyMeta,
    baseCurrency,
    rates,
    saveWorkspaceCurrency,
  } = useCurrency();
  const { business } = useAuth();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelect = (code) => {
    setDisplayCurrency(code);
    setOpen(false);
  };

  const handleSaveDefault = async () => {
    setSaving(true);
    try {
      await saveWorkspaceCurrency(displayCurrency);
      toast.success(`Workspace default currency updated to ${displayCurrency}.`);
      setOpen(false);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#101828] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3867FF] ${
          compact ? 'h-9 px-2.5' : 'h-9 px-3'
        }`}
        aria-label="Switch currency"
      >
        <Globe className="w-3.5 h-3.5 text-[#3867FF] shrink-0" />
        <span className="font-mono font-semibold">{currencyMeta.code}</span>
        <span className="text-slate-500">({currencyMeta.symbol.trim()})</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-50">
          <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#101828]">Display Currency</span>
            <span className="font-mono text-[11px] text-slate-400">
              $1 = ₦{Math.round(rates.NGN || 1600).toLocaleString()}
            </span>
          </div>

          <div className="max-h-64 overflow-y-auto py-1">
            {currencies.map((c) => {
              const active = c.code === displayCurrency;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => handleSelect(c.code)}
                  className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                    active ? 'bg-[#3867FF]/[0.05] text-[#101828] font-semibold' : 'text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-mono w-8 text-[#101828] font-semibold">{c.code}</span>
                    <span className="truncate text-slate-600">{c.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-slate-500">{c.symbol.trim()}</span>
                    {active && <Check className="w-3.5 h-3.5 text-[#3867FF]" />}
                  </span>
                </button>
              );
            })}
          </div>

          {showWorkspaceSave && business && displayCurrency !== baseCurrency && (
            <div className="px-3 pt-2 pb-1 border-t border-slate-100">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveDefault}
                className="w-full py-1.5 px-2.5 rounded-lg bg-[#101828] text-white text-[11px] font-medium hover:bg-[#1D2939] transition-colors disabled:opacity-60"
              >
                {saving ? 'Saving...' : `Set ${displayCurrency} as workspace default`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
