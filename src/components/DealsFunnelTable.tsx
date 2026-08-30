import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  TrendingUp, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Layers, 
  ChevronRight,
  X,
  Target
} from 'lucide-react';
import { Deal } from '../types';
import { formatINR } from './KpiMetricsRow';

interface DealsFunnelTableProps {
  deals: Deal[];
}

export const DealsFunnelTable: React.FC<DealsFunnelTableProps> = ({ deals }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [probabilityFilter, setProbabilityFilter] = useState('ALL');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('ALL');
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);

  const sectors = useMemo(() => Array.from(new Set(deals.map(d => d.sector))), [deals]);
  const products = useMemo(() => Array.from(new Set(deals.map(d => d.productDeal))), [deals]);

  const filteredDeals = useMemo(() => {
    return deals.filter(deal => {
      const matchSearch = searchTerm === '' ||
        deal.dealName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        deal.clientCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        deal.ownerCode.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === 'ALL' || deal.dealStatus === statusFilter;
      const matchProb = probabilityFilter === 'ALL' || deal.closureProbability === probabilityFilter;
      const matchSector = sectorFilter === 'ALL' || deal.sector === sectorFilter;
      const matchProduct = productFilter === 'ALL' || deal.productDeal === productFilter;

      return matchSearch && matchStatus && matchProb && matchSector && matchProduct;
    });
  }, [deals, searchTerm, statusFilter, probabilityFilter, sectorFilter, productFilter]);

  const totalValue = filteredDeals.reduce((sum, d) => sum + d.maskedDealValue, 0);
  const totalWon = filteredDeals.filter(d => d.dealStatus === 'Won').reduce((sum, d) => sum + d.maskedDealValue, 0);
  const totalOpen = filteredDeals.filter(d => d.dealStatus === 'Open').reduce((sum, d) => sum + d.maskedDealValue, 0);
  
  const weightedOpen = filteredDeals.filter(d => d.dealStatus === 'Open').reduce((sum, d) => {
    const weight = d.closureProbability === 'High' ? 0.8 : d.closureProbability === 'Medium' ? 0.5 : 0.2;
    return sum + (d.maskedDealValue * weight);
  }, 0);

  const exportCSV = () => {
    const headers = ['Deal Name', 'Client Code', 'Owner Code', 'Status', 'Stage', 'Probability', 'Value (INR)', 'Sector', 'Product', 'Tentative Close Date'];
    const rows = filteredDeals.map(d => [
      `"${d.dealName}"`,
      d.clientCode,
      d.ownerCode,
      d.dealStatus,
      `"${d.dealStage}"`,
      d.closureProbability,
      d.maskedDealValue,
      d.sector,
      `"${d.productDeal}"`,
      d.tentativeCloseDate || ''
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Skylark_Deals_Pipeline_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      
      {/* Search & Filter Header */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search deals by Name, Client Code, or Owner..."
            className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500 transition"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Open">Open Deals</option>
            <option value="Won">Won Deals</option>
            <option value="Dead">Dead / Lost</option>
            <option value="On Hold">On Hold</option>
          </select>

          <select
            value={probabilityFilter}
            onChange={(e) => setProbabilityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Probabilities</option>
            <option value="High">High Probability</option>
            <option value="Medium">Medium Probability</option>
            <option value="Low">Low Probability</option>
          </select>

          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Sectors ({sectors.length})</option>
            {sectors.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Products</option>
            {products.map(p => <option key={p} value={p}>{p}</option>)}
          </select>

          <button
            onClick={exportCSV}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

      </div>

      {/* Aggregate metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Total Filtered Deals</span>
          <span className="font-mono font-bold text-white text-sm">{filteredDeals.length} / {deals.length}</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Open Pipeline</span>
          <span className="font-mono font-bold text-blue-400 text-sm">{formatINR(totalOpen)}</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Weighted Pipeline</span>
          <span className="font-mono font-bold text-indigo-400 text-sm">{formatINR(weightedOpen)}</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Won Value</span>
          <span className="font-mono font-bold text-emerald-400 text-sm">{formatINR(totalWon)}</span>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[560px]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold z-10">
              <tr>
                <th className="py-3 px-3">Deal Name</th>
                <th className="py-3 px-3">Client & Owner</th>
                <th className="py-3 px-3">Sector</th>
                <th className="py-3 px-3">Product Type</th>
                <th className="py-3 px-3">Stage</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center">Probability</th>
                <th className="py-3 px-3 text-right">Deal Value (₹)</th>
                <th className="py-3 px-3 text-center">Tentative Close</th>
                <th className="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredDeals.map((deal) => (
                <tr
                  key={deal.id}
                  onClick={() => setSelectedDeal(deal)}
                  className="hover:bg-slate-800/50 cursor-pointer transition"
                >
                  <td className="py-3 px-3">
                    <span className="font-bold text-white">{deal.dealName}</span>
                  </td>

                  <td className="py-3 px-3">
                    <div className="font-mono text-slate-300">{deal.clientCode}</div>
                    <div className="text-[10px] font-mono text-slate-500">{deal.ownerCode}</div>
                  </td>

                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 border border-slate-700">
                      {deal.sector}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-slate-300">
                    {deal.productDeal}
                  </td>

                  <td className="py-3 px-3 text-slate-400 max-w-[160px] truncate" title={deal.dealStage}>
                    {deal.dealStage}
                  </td>

                  <td className="py-3 px-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      deal.dealStatus === 'Won'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : deal.dealStatus === 'Open'
                        ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        : deal.dealStatus === 'Dead'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {deal.dealStatus}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                      deal.closureProbability === 'High'
                        ? 'text-emerald-400'
                        : deal.closureProbability === 'Medium'
                        ? 'text-amber-400'
                        : 'text-slate-400'
                    }`}>
                      {deal.closureProbability}
                    </span>
                  </td>

                  <td className="py-3 px-3 font-mono text-right font-bold text-white">
                    {formatINR(deal.maskedDealValue)}
                  </td>

                  <td className="py-3 px-3 font-mono text-center text-slate-400 text-[11px]">
                    {deal.tentativeCloseDate || '—'}
                  </td>

                  <td className="py-3 px-3 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDeal(deal);
                      }}
                      className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}

              {filteredDeals.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500 text-xs">
                    No deals match the selected criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Deal Modal */}
      {selectedDeal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-6">
            
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-400">
                  Deal Details
                </span>
                <h3 className="text-xl font-bold text-white mt-0.5">{selectedDeal.dealName}</h3>
                <p className="text-xs text-slate-400">
                  Client: <span className="text-white font-mono">{selectedDeal.clientCode}</span> • Owner: <span className="text-white font-mono">{selectedDeal.ownerCode}</span>
                </p>
              </div>

              <button
                onClick={() => setSelectedDeal(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Deal Value</div>
                <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
                  {formatINR(selectedDeal.maskedDealValue)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Closure Probability</div>
                <div className="text-lg font-bold text-white mt-0.5">
                  {selectedDeal.closureProbability}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                <span className="text-slate-400">Deal Status:</span>
                <span className="font-semibold text-white">{selectedDeal.dealStatus}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                <span className="text-slate-400">Deal Stage:</span>
                <span className="font-semibold text-white">{selectedDeal.dealStage}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                <span className="text-slate-400">Sector:</span>
                <span className="font-semibold text-sky-400">{selectedDeal.sector}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                <span className="text-slate-400">Product Offering:</span>
                <span className="font-semibold text-indigo-400">{selectedDeal.productDeal}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                <span className="text-slate-400">Tentative Close Date:</span>
                <span className="font-mono text-white">{selectedDeal.tentativeCloseDate || 'Not specified'}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Created Date:</span>
                <span className="font-mono text-white">{selectedDeal.createdDate || 'Not specified'}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedDeal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
