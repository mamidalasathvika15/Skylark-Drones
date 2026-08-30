import React from 'react';
import { 
  TrendingUp, 
  CheckCircle2, 
  Receipt, 
  Wallet, 
  AlertCircle, 
  Activity,
  ArrowUpRight,
  ShieldAlert
} from 'lucide-react';
import { DataQualityAudit } from '../types';

interface KpiMetricsRowProps {
  audit: DataQualityAudit;
  onFilterPriorityAR?: () => void;
  onFilterStuckOrders?: () => void;
}

export function formatINR(val: number): string {
  if (val >= 10000000) {
    return `₹${(val / 10000000).toFixed(2)} Cr`;
  }
  if (val >= 100000) {
    return `₹${(val / 100000).toFixed(2)} L`;
  }
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

export const KpiMetricsRow: React.FC<KpiMetricsRowProps> = ({
  audit,
  onFilterPriorityAR,
  onFilterStuckOrders
}) => {
  const { kpiSummary } = audit;

  const cards = [
    {
      id: 'pipeline',
      title: 'Total Pipeline',
      value: formatINR(kpiSummary.totalPipelineValue),
      subtext: `Weighted: ${formatINR(kpiSummary.weightedPipelineValue)}`,
      icon: TrendingUp,
      accentColor: 'from-blue-500/20 to-sky-500/10 border-blue-500/30 text-blue-400',
      badge: `${audit.cleanDealsCount} Active Deals`,
      badgeColor: 'bg-blue-500/10 text-blue-300 border-blue-500/20'
    },
    {
      id: 'won',
      title: 'Closed-Won Revenue',
      value: formatINR(kpiSummary.totalWonValue),
      subtext: `Sales Win Rate: ${kpiSummary.winRatePercentage}%`,
      icon: CheckCircle2,
      accentColor: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-400',
      badge: 'High Conversion',
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
    },
    {
      id: 'billed',
      title: 'Billed Work (Inc. GST)',
      value: formatINR(kpiSummary.totalBilledValue),
      subtext: `Active WOs: ${kpiSummary.activeWorkOrdersCount}`,
      icon: Receipt,
      accentColor: 'from-indigo-500/20 to-violet-500/10 border-indigo-500/30 text-indigo-400',
      badge: `${audit.totalWorkOrders} Total WOs`,
      badgeColor: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
    },
    {
      id: 'collected',
      title: 'Collected Inflow',
      value: formatINR(kpiSummary.totalCollectedValue),
      subtext: `Collection Rate: ${kpiSummary.collectionEfficiencyPercentage}%`,
      icon: Wallet,
      accentColor: 'from-cyan-500/20 to-teal-500/10 border-cyan-500/30 text-cyan-400',
      badge: 'Realized Cash',
      badgeColor: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20'
    },
    {
      id: 'receivables',
      title: 'Net Receivables',
      value: formatINR(kpiSummary.totalReceivableValue),
      subtext: `Priority AR: ${formatINR(kpiSummary.totalArPriorityReceivable)}`,
      icon: AlertCircle,
      accentColor: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-400',
      badge: 'Action Required',
      badgeColor: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
      onClick: onFilterPriorityAR
    },
    {
      id: 'bottlenecks',
      title: 'Execution Health',
      value: `${kpiSummary.activeWorkOrdersCount} Active`,
      subtext: `${kpiSummary.stuckWorkOrdersCount} Paused / Stuck`,
      icon: Activity,
      accentColor: 'from-rose-500/20 to-pink-500/10 border-rose-500/30 text-rose-400',
      badge: `Data ${audit.overallHealthScore}%`,
      badgeColor: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
      onClick: onFilterStuckOrders
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            onClick={card.onClick}
            className={`relative overflow-hidden rounded-xl bg-slate-900/90 border p-4 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg ${
              card.onClick ? 'cursor-pointer' : ''
            } ${card.accentColor}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400 truncate pr-1">
                {card.title}
              </span>
              <Icon className="w-4 h-4 shrink-0 opacity-80" />
            </div>

            <div className="text-xl font-bold text-white tracking-tight font-mono mb-1">
              {card.value}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="truncate">{card.subtext}</span>
            </div>

            <div className="mt-2.5">
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${card.badgeColor}`}>
                {card.badge}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
