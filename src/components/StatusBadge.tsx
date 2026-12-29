import { AlertTriangle, CheckCircle2, GitMerge, MinusCircle } from 'lucide-react';
import type { CompanyStatus } from '../types/company.ts';

interface StatusStyle {
  readonly icon: typeof CheckCircle2;
  readonly className: string;
}

const STATUS_STYLES: Readonly<Record<CompanyStatus, StatusStyle>> = {
  Active: {
    icon: CheckCircle2,
    className:
      'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  Amalgamated: {
    icon: GitMerge,
    className:
      'border-blue-200 bg-blue-50 text-blue-800',
  },
  'Strike Off': {
    icon: MinusCircle,
    className:
      'border-slate-300 bg-slate-100 text-slate-700',
  },
  'Under Liquidation': {
    icon: AlertTriangle,
    className:
      'border-amber-200 bg-amber-50 text-amber-900',
  },
};

export interface StatusBadgeProps {
  readonly status: CompanyStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
