import React, { useState } from 'react';
import { 
  BarChart3, 
  PieChart as PieIcon, 
  TrendingUp, 
  AlertOctagon, 
  ShieldAlert, 
  Award, 
  Layers, 
  Users, 
  ArrowUpRight,
  Filter,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  CartesianGrid, 
  Legend,
  LineChart,
  Line
} from 'recharts';
import { DataQualityAudit, WorkOrder, Deal } from '../types';
import { formatINR } from './KpiMetricsRow';

interface ExecutiveDashboardProps {
  audit: DataQualityAudit;
  workOrders: WorkOrder[];
  deals: Deal[];
  onSelectSector?: (sector: string) => void;
  onOpenWorkOrders?: () => void;
  onOpenDeals?: () => void;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b', '#14b8a6'];

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  audit,
  workOrders,
  deals,
  onSelectSector,
  onOpenWorkOrders,
  onOpenDeals
}) => {
  const [selectedSectorFilter, setSelectedSectorFilter] = useState<string>('ALL');

  // Sector stats array for chart
  const sectorData = Object.entries(audit.sectorStats).map(([sec, s]: [string, any]) => ({
    sector: sec,
    Pipeline: Math.round((s.dealValue || 0) / 1e5),
    Won: Math.round((s.wonValue || 0) / 1e5),
    Billed: Math.round((s.billedValue || 0) / 1e5),
    Collected: Math.round((s.collectedValue || 0) / 1e5),
    Receivables: Math.round((s.receivableValue || 0) / 1e5),
    dealsCount: s.dealsCount || 0,
    woCount: s.workOrdersCount || 0
  }));

  // Top Priority Debtors
  const topDebtors = workOrders
    .filter(w => w.amountReceivable > 0)
    .sort((a, b) => b.amountReceivable - a.amountReceivable)
    .slice(0, 6);

  // Stage Distribution
  const stageMap: Record<string, number> = {};
  deals.forEach(d => {
    const stage = d.dealStage.replace(/^[A-O]\.\s*/, '');
    stageMap[stage] = (stageMap[stage] || 0) + d.maskedDealValue;
  });

  const stageData = Object.entries(stageMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([stage, val]) => ({
      stage,
      value: Math.round(val / 1e5)
    }));

  // Product Split
  const productMap: Record<string, number> = {};
  deals.forEach(d => {
    productMap[d.productDeal] = (productMap[d.productDeal] || 0) + d.maskedDealValue;
  });
  const productData = Object.entries(productMap).map(([prod, val]) => ({
    name: prod,
    value: Math.round(val / 1e5)
  }));

  // BD Owners Ranking
  const ownerRankings = Object.entries(audit.ownerStats)
    .map(([owner, stats]: [string, any]) => ({
      owner,
      deals: stats.dealsCount || 0,
      totalPipeline: stats.totalDealValue || 0,
      wonValue: stats.wonDealValue || 0,
      billedValue: stats.billedValue || 0,
      collectedValue: stats.collectedValue || 0,
      winRate: stats.winRate || 0
    }))
    .sort((a, b) => b.wonValue - a.wonValue);

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Sector Financial Matrix */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              <span>Cross-Board Sector Performance: Pipeline vs Revenue Realized</span>
            </h3>
            <p className="text-xs text-slate-400">
              Correlating Monday.com Deal Funnel with Work Order Billing and Inflow by Sector (in ₹ Lakhs)
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400">Sector:</span>
            <select
              value={selectedSectorFilter}
              onChange={(e) => setSelectedSectorFilter(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Sectors ({sectorData.length})</option>
              {sectorData.map(s => (
                <option key={s.sector} value={s.sector}>{s.sector}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="h-80 w-full text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={selectedSectorFilter === 'ALL' ? sectorData : sectorData.filter(s => s.sector === selectedSectorFilter)}
              margin={{ top: 10, right: 30, left: 10, bottom: 25 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="sector" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} label={{ value: '₹ in Lakhs', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }}
                formatter={(value: any) => [`₹${value} Lakhs`, '']}
              />
              <Legend wrapperStyle={{ paddingTop: '10px' }} />
              <Bar dataKey="Pipeline" name="Open Pipeline" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Won" name="Revenue Won" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Billed" name="Billed Execution" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Collected" name="Cash Collected" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Receivables" name="Outstanding AR" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Middle Grid: BD Leaderboard & Deal Stage Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* BD Owners Performance Table (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Award className="w-5 h-5 text-amber-400" />
                <span>BD Owner & Account Lead Performance</span>
              </h3>
              <p className="text-xs text-slate-400">
                Ranked by Closed-Won Deal Value, Sales Win Rate, and Executed Work
              </p>
            </div>
            <button 
              onClick={onOpenDeals}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
            >
              <span>View Deals</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-medium">
                  <th className="pb-3 pr-2">Owner Code</th>
                  <th className="pb-3 px-2">Total Deals</th>
                  <th className="pb-3 px-2">Pipeline Value</th>
                  <th className="pb-3 px-2">Won Revenue</th>
                  <th className="pb-3 px-2">Win Rate</th>
                  <th className="pb-3 px-2">Billed Work</th>
                  <th className="pb-3 pl-2">Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {ownerRankings.map((o, idx) => (
                  <tr key={o.owner} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 pr-2 font-mono font-bold text-white flex items-center space-x-2">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                        idx === 0 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                        idx === 1 ? 'bg-slate-400/20 text-slate-300 border border-slate-400/30' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {idx + 1}
                      </span>
                      <span>{o.owner}</span>
                    </td>
                    <td className="py-3 px-2 text-slate-300">{o.deals}</td>
                    <td className="py-3 px-2 font-mono text-blue-400 font-semibold">{formatINR(o.totalPipeline)}</td>
                    <td className="py-3 px-2 font-mono text-emerald-400 font-semibold">{formatINR(o.wonValue)}</td>
                    <td className="py-3 px-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        o.winRate >= 50 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        o.winRate > 0 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {o.winRate}%
                      </span>
                    </td>
                    <td className="py-3 px-2 font-mono text-indigo-300">{formatINR(o.billedValue)}</td>
                    <td className="py-3 pl-2 font-mono text-cyan-300">{formatINR(o.collectedValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Product Type Breakdown (1 Col) */}
        <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl flex flex-col">
          <h3 className="text-base font-bold text-white flex items-center space-x-2 mb-1">
            <PieIcon className="w-5 h-5 text-sky-400" />
            <span>Product Offering Mix</span>
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Pure Service vs Spectra Software & Drone In-A-Box Docks
          </p>

          <div className="h-60 w-full text-xs flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={productData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  label={({ name, percent }) => `${name.substring(0, 10)} ${(percent * 100).toFixed(0)}%`}
                >
                  {productData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }}
                  formatter={(value: any) => [`₹${value} Lakhs`, 'Volume']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Bottom Grid: Priority AR Debtors & Bottleneck Work Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Priority AR Debtors */}
        <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" />
                <span>Priority AR Debtors Watchlist</span>
              </h3>
              <p className="text-xs text-slate-400">
                Immediate collection follow-ups required for high-balance accounts
              </p>
            </div>
            <button
              onClick={onOpenWorkOrders}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
            >
              <span>View All AR</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {topDebtors.map((w) => (
              <div 
                key={w.id} 
                className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between transition"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-white text-xs">{w.dealName}</span>
                    <span className="text-[10px] font-mono text-slate-400">({w.customerCode})</span>
                    {w.isArPriority && (
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        Priority AR
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Sector: <span className="text-slate-300">{w.sector}</span> • Status: <span className="text-slate-300">{w.invoiceStatus}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm font-bold font-mono text-amber-400">
                    {formatINR(w.amountReceivable)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Billed: {formatINR(w.billedInclGst)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Operational Execution Bottlenecks */}
        <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <AlertOctagon className="w-5 h-5 text-rose-400" />
                <span>Execution Bottlenecks & Stuck Work</span>
              </h3>
              <p className="text-xs text-slate-400">
                Work orders paused or awaiting client sign-off before invoice generation
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {workOrders
              .filter(w => w.executionStatus.includes('Pause') || w.billingStatus === 'Stuck' || w.invoiceStatus === 'Stuck')
              .slice(0, 5)
              .map(w => (
                <div 
                  key={w.id} 
                  className="p-3 rounded-xl bg-rose-950/20 border border-rose-900/30 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-white text-xs">{w.dealName}</span>
                      <span className="text-[10px] font-mono text-rose-300">({w.serialNumber})</span>
                    </div>
                    <div className="text-[11px] text-rose-200/80 mt-0.5">
                      Execution: {w.executionStatus} • Type: {w.typeOfWork}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-bold font-mono text-rose-300">
                      {formatINR(w.amountInclGst)}
                    </div>
                    <span className="px-1.5 py-0.2 rounded text-[10px] bg-rose-900/40 text-rose-300 border border-rose-700/50">
                      Paused
                    </span>
                  </div>
                </div>
              ))}

            {workOrders.filter(w => w.executionStatus.includes('Pause') || w.billingStatus === 'Stuck').length === 0 && (
              <div className="p-6 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
                No stalled or blocked executions currently logged.
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
