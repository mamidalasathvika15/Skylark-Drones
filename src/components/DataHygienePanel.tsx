import React, { useState } from 'react';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  FileCode, 
  RefreshCw, 
  Zap, 
  Sparkles, 
  HelpCircle,
  Database,
  ArrowRight
} from 'lucide-react';
import { DataQualityAudit, WorkOrder, Deal } from '../types';

interface DataHygienePanelProps {
  audit: DataQualityAudit;
  workOrders: WorkOrder[];
  deals: Deal[];
  onTriggerReAudit: () => void;
}

export const DataHygienePanel: React.FC<DataHygienePanelProps> = ({
  audit,
  workOrders,
  deals,
  onTriggerReAudit
}) => {
  const [activeView, setActiveView] = useState<'rules' | 'raw_inspect'>('rules');

  const { issuesSummary } = audit;

  const rules = [
    {
      id: 'rule-negative-ar',
      title: 'Negative Receivable Reconciliation',
      category: 'Financial Accuracy',
      description: 'Identifies over-collections or formula artifacts resulting in negative receivables and normalizes them for cashflow safety while creating an audit alert.',
      impactCount: issuesSummary.negativeReceivables,
      severity: 'High',
      status: 'Enforced'
    },
    {
      id: 'rule-gst-synthesis',
      title: '18% GST Reconciliation & Synthesis',
      category: 'Tax & Compliance',
      description: 'When Amount (Incl. of GST) is 0 or omitted while Amount (Excl. of GST) exists, automatically computes the standard 18% GST gross value.',
      impactCount: issuesSummary.mismatchedTotals,
      severity: 'Medium',
      status: 'Enforced'
    },
    {
      id: 'rule-sector-norm',
      title: 'Cross-Sector Taxonomy Normalization',
      category: 'Taxonomy',
      description: 'Standardizes messy sector names (e.g. "Renewable Energy", "Solar", "Wind" → "Renewables"; "Mining Ops", "Coal" → "Mining").',
      impactCount: audit.totalWorkOrders + audit.totalDeals,
      severity: 'Low',
      status: 'Enforced'
    },
    {
      id: 'rule-dates',
      title: 'PO & Milestone Date Imputation',
      category: 'Timeline',
      description: 'Flags work orders missing both Date of PO and Probable Start Date to prevent untracked execution drift.',
      impactCount: issuesSummary.missingDates,
      severity: 'Medium',
      status: 'Enforced'
    },
    {
      id: 'rule-unbilled',
      title: 'Unbilled Backlog Detection',
      category: 'Revenue Leakage',
      description: 'Monitors executed work orders where PO value exceeds billed milestone value and flags unbilled revenue to the finance team.',
      impactCount: issuesSummary.unbilledBacklog,
      severity: 'High',
      status: 'Enforced'
    },
    {
      id: 'rule-stuck',
      title: 'Stuck & Paused Execution Sentinel',
      category: 'Operations',
      description: 'Tracks paused field operations or blocked billing milestones for executive intervention.',
      impactCount: issuesSummary.stuckOrPaused,
      severity: 'High',
      status: 'Enforced'
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Health Score Summary */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-9 h-9 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-xl font-bold text-white">Data Hygiene & Quality Engine</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {audit.overallHealthScore}% Integrity Score
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Automated data validation pipeline reconciling raw Monday.com boards: {audit.totalWorkOrders} Work Orders & {audit.totalDeals} Pipeline Deals.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={onTriggerReAudit}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Run Live Re-Audit</span>
            </button>
          </div>
        </div>

        {/* Audit Metrics Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-800">
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400">Total Records</div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">
              {audit.totalWorkOrders + audit.totalDeals}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400">Pristine Records</div>
            <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
              {audit.cleanWorkOrdersCount + audit.cleanDealsCount}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400">Auto-Reconciled</div>
            <div className="text-lg font-bold font-mono text-indigo-400 mt-0.5">
              {audit.workOrdersWithIssuesCount + audit.dealsWithIssuesCount}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400">Negative AR Fixed</div>
            <div className="text-lg font-bold font-mono text-amber-400 mt-0.5">
              {issuesSummary.negativeReceivables}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400">Unbilled Backlog</div>
            <div className="text-lg font-bold font-mono text-rose-400 mt-0.5">
              {issuesSummary.unbilledBacklog} WOs
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400">Stuck Sentinel</div>
            <div className="text-lg font-bold font-mono text-cyan-400 mt-0.5">
              {issuesSummary.stuckOrPaused} WOs
            </div>
          </div>
        </div>
      </div>

      {/* Rules Engine Grid */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Zap className="w-5 h-5 text-indigo-400" />
              <span>Automated Sanitization & Business Rules Catalog</span>
            </h3>
            <p className="text-xs text-slate-400">
              Deterministic cleaning logic applied prior to passing data to executive dashboards and Gemini AI
            </p>
          </div>

          <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveView('rules')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeView === 'rules' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Cleaning Rules
            </button>
            <button
              onClick={() => setActiveView('raw_inspect')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeView === 'raw_inspect' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Raw Schema Preview
            </button>
          </div>
        </div>

        {activeView === 'rules' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {rule.category}
                    </span>
                    <span className="flex items-center space-x-1 text-[10px] text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{rule.status}</span>
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white mb-1.5">{rule.title}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed mb-3">
                    {rule.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Affected Records:</span>
                  <span className="font-mono font-bold text-white">{rule.impactCount}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto max-h-96">
            <pre>{JSON.stringify({
              sampleCleanedWorkOrder: workOrders[0],
              sampleCleanedDeal: deals[0],
              auditMetrics: audit.kpiSummary
            }, null, 2)}</pre>
          </div>
        )}
      </div>

    </div>
  );
};
