import React from "react";
import { CheckCircle2, RefreshCw, Sparkles, X } from "lucide-react";
import { getPlanBenefits } from "../../api/planBenefits";

/**
 * Confirmation modal for activating a zero-price (free) subscription plan.
 */
const FreePlanConfirmModal = ({ plan, loading, onConfirm, onCancel }) => {
  if (!plan) return null;
  const benefits = getPlanBenefits(plan);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-gray-100 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Activate {plan.name}?
              </h3>
              <p className="text-xs text-gray-500">
                ₹0 • {plan.duration_days ? `${plan.duration_days} Days Validity` : "Free Access"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">
            Confirming will immediately activate <span className="font-semibold text-gray-900">{plan.name}</span> on your account with no payment required.
          </p>

          {benefits.length > 0 && (
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 space-y-2 max-h-52 overflow-y-auto">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Included Features
              </p>
              <ul className="space-y-1.5 text-xs text-gray-700">
                {benefits.map((b, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center gap-2 transition-colors disabled:opacity-60"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Activating...
              </>
            ) : (
              "Confirm & Activate"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FreePlanConfirmModal;
