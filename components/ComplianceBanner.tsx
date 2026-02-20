import React, { useState, useEffect } from 'react';
import {
  getComplianceBannerState,
  onComplianceStatusChange,
} from '../services/complianceService';

function formatLastUpdated(ts: number): string {
  const diffMs = Date.now() - ts;
  const diffM = Math.floor(diffMs / 60_000);
  const diffH = Math.floor(diffMs / 3_600_000);
  const diffD = Math.floor(diffMs / 86_400_000);
  if (diffM < 60) return `${diffM}m ago`;
  if (diffH < 24) return `${diffH}h ago`;
  return `${diffD}d ago`;
}

export const ComplianceBanner: React.FC = () => {
  const [state, setState] = useState(getComplianceBannerState);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const unsubscribe = onComplianceStatusChange(() => {
      setState(getComplianceBannerState());
    });
    return unsubscribe;
  }, []);

  if (!state.unavailable || dismissed) return null;

  const lastText = state.lastSuccessAt
    ? ` — last updated ${formatLastUpdated(state.lastSuccessAt)}`
    : '';

  return (
    <div
      className="flex items-center justify-between gap-3 px-4 py-2 bg-amber-900/30 border-b border-amber-700/50 text-amber-200 text-sm"
      role="status"
    >
      <span>
        Compliance checks temporarily unavailable{lastText}.
      </span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="shrink-0 text-amber-400 hover:text-amber-200 underline"
        aria-label="Dismiss"
      >
        Dismiss
      </button>
    </div>
  );
};
