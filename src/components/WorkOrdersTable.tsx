import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Layers, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ChevronRight, 
  X,
  FileSpreadsheet,
  Calendar,
  DollarSign
} from 'lucide-react';
import { WorkOrder } from '../types';
import { formatINR } from './KpiMetricsRow';

interface WorkOrdersTableProps {
  workOrders: WorkOrder[];
  initialPriorityOnly?: boolean;
}

export const WorkOrdersTable: React.FC<WorkOrdersTableProps> = ({
  workOrders,
  initialPriorityOnly = false
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [executionFilter, setExecutionFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState(initialPriorityOnly ? 'PRIORITY' : 'ALL');
  const [selectedOrder, setSelectedOrder] = useState<WorkOrder | null>(null);

  // Extract unique sectors and execution statuses
  const sectors = useMemo(() => Array.from(new Set(workOrders.map(w => w.sector))), [workOrders]);
  const execStatuses = useMemo(() => Array.from(new Set(workOrders.map(w => w.executionStatus))), [workOrders]);

  // Filtered dataset
  const filteredOrders = useMemo(() => {
    return workOrders.filter(order => {
      const matchSearch = searchTerm === '' ||
        order.dealName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customerCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.ownerCode.toLowerCase().includes(searchTerm.toLowerCase());

      const matchSector = sectorFilter === 'ALL' || order.sector === sectorFilter;
      const matchExec = executionFilter === 'ALL' || order.executionStatus === executionFilter;
      const matchPriority = priorityFilter === 'ALL' || (priorityFilter === 'PRIORITY' ? order.isArPriority : !order.isArPriority);

      return matchSearch && matchSector && matchExec && matchPriority;
    });
  }, [workOrders, searchTerm, sectorFilter, executionFilter, priorityFilter]);

  // Totals for filtered set
  const totalBilled = filteredOrders.reduce((sum, w) => sum + w.billedInclGst, 0);
  const totalCollected = filteredOrders.reduce((sum, w) => sum + w.collectedInclGst, 0);
  const totalReceivable = filteredOrders.reduce((sum, w) => sum + w.amountReceivable, 0);

  const exportCSV = () => {
    const headers = ['Serial #', 'Deal Name', 'Customer Code', 'Sector', 'Owner', 'Exec Status', 'Amt Incl GST', 'Billed Incl GST', 'Collected', 'Receivable', 'Priority AR'];
    const rows = filteredOrders.map(w => [
      w.serialNumber,
      `"${w.dealName}"`,
      w.customerCode,
      w.sector,
      w.ownerCode,
      `"${w.executionStatus}"`,
      w.amountInclGst,
      w.billedInclGst,
      w.collectedInclGst,
      w.amountReceivable,
      w.isArPriority ? 'Yes' : 'No'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Skylark_Work_Orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      
      {/* Control bar: Search, Filters & Export */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Search input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Deal, Customer Code, Serial #, or Owner..."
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

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Sector filter */}
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Sectors ({sectors.length})</option>
            {sectors.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* Execution status filter */}
          <select
            value={executionFilter}
            onChange={(e) => setExecutionFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Exec Statuses</option>
            {execStatuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* Priority filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Accounts</option>
            <option value="PRIORITY">Priority AR Only</option>
            <option value="STANDARD">Standard Accounts</option>
          </select>

          {/* Export CSV button */}
          <button
            onClick={exportCSV}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

      </div>

      {/* Aggregate Snapshot Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Showing Work Orders</span>
          <span className="font-mono font-bold text-white text-sm">{filteredOrders.length} / {workOrders.length}</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Total Billed</span>
          <span className="font-mono font-bold text-indigo-400 text-sm">{formatINR(totalBilled)}</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Total Collected</span>
          <span className="font-mono font-bold text-cyan-400 text-sm">{formatINR(totalCollected)}</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Net Receivable</span>
          <span className="font-mono font-bold text-amber-400 text-sm">{formatINR(totalReceivable)}</span>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[560px]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold z-10">
              <tr>
                <th className="py-3 px-3">Serial #</th>
                <th className="py-3 px-3">Deal & Customer</th>
                <th className="py-3 px-3">Sector</th>
                <th className="py-3 px-3">Exec Status</th>
                <th className="py-3 px-3 text-right">WO Amount (₹)</th>
                <th className="py-3 px-3 text-right">Billed (₹)</th>
                <th className="py-3 px-3 text-right">Collected (₹)</th>
                <th className="py-3 px-3 text-right">Receivable (₹)</th>
                <th className="py-3 px-3 text-center">AR Priority</th>
                <th className="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredOrders.map((order) => {
                const hasIssues = order.dataQualityIssues && order.dataQualityIssues.length > 0;
                return (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="hover:bg-slate-800/50 cursor-pointer transition"
                  >
                    <td className="py-3 px-3 font-mono font-medium text-slate-400">
                      {order.serialNumber}
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-white">{order.dealName}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {order.customerCode} • {order.ownerCode}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                        {order.sector}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        order.executionStatus === 'Executed until current month' || order.executionStatus === 'Completed'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : order.executionStatus.includes('Pause')
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                      }`}>
                        {order.executionStatus}
                      </span>
                    </td>

                    <td className="py-3 px-3 font-mono text-right text-slate-300">
                      {formatINR(order.amountInclGst)}
                    </td>

                    <td className="py-3 px-3 font-mono text-right text-indigo-300">
                      {formatINR(order.billedInclGst)}
                    </td>

                    <td className="py-3 px-3 font-mono text-right text-cyan-300 font-medium">
                      {formatINR(order.collectedInclGst)}
                    </td>

                    <td className="py-3 px-3 font-mono text-right font-bold">
                      <span className={order.amountReceivable > 0 ? 'text-amber-400' : 'text-slate-500'}>
                        {formatINR(order.amountReceivable)}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center">
                      {order.isArPriority ? (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          Priority
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-600">—</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(order);
                        }}
                        className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500 text-xs">
                    No work orders found matching current search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal / Drawer for Selected Work Order */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/40">
                    {selectedOrder.serialNumber}
                  </span>
                  <h3 className="text-lg font-bold text-white">{selectedOrder.dealName}</h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Customer: <span className="text-white font-mono">{selectedOrder.customerCode}</span> • Owner: <span className="text-white font-mono">{selectedOrder.ownerCode}</span> • Sector: <span className="text-sky-400">{selectedOrder.sector}</span>
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Reconciliation Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Total PO Value (Inc. GST)</div>
                <div className="text-base font-bold font-mono text-white mt-1">
                  {formatINR(selectedOrder.amountInclGst)}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Excl GST: {formatINR(selectedOrder.amountExclGst)}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Billed Value (Inc. GST)</div>
                <div className="text-base font-bold font-mono text-indigo-400 mt-1">
                  {formatINR(selectedOrder.billedInclGst)}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Invoice: {selectedOrder.latestInvoiceNo || 'N/A'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Collected Amount</div>
                <div className="text-base font-bold font-mono text-cyan-400 mt-1">
                  {formatINR(selectedOrder.collectedInclGst)}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Status: {selectedOrder.collectionStatus || 'Partial'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Amount Receivable</div>
                <div className="text-base font-bold font-mono text-amber-400 mt-1">
                  {formatINR(selectedOrder.amountReceivable)}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Priority: {selectedOrder.isArPriority ? 'YES (High Alert)' : 'Standard'}
                </div>
              </div>
            </div>

            {/* Execution & Milestone Details */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <h4 className="font-semibold text-slate-300 flex items-center space-x-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-400" />
                  <span>Timeline & PO Dates</span>
                </h4>
                <div className="space-y-1 text-slate-400">
                  <div>Date of PO: <span className="text-white font-mono">{selectedOrder.dateOfPO || 'Not Recorded'}</span></div>
                  <div>Probable Start: <span className="text-white font-mono">{selectedOrder.probableStartDate || 'N/A'}</span></div>
                  <div>Probable End: <span className="text-white font-mono">{selectedOrder.probableEndDate || 'N/A'}</span></div>
                  <div>Data Delivery: <span className="text-white font-mono">{selectedOrder.dataDeliveryDate || 'Pending'}</span></div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <h4 className="font-semibold text-slate-300 flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Scope & Software</span>
                </h4>
                <div className="space-y-1 text-slate-400">
                  <div>Nature: <span className="text-white">{selectedOrder.natureOfWork}</span></div>
                  <div>Work Type: <span className="text-white">{selectedOrder.typeOfWork}</span></div>
                  <div>Software: <span className="text-white">{selectedOrder.skylarkSoftware}</span></div>
                  <div>Document: <span className="text-white">{selectedOrder.documentType}</span></div>
                </div>
              </div>
            </div>

            {/* Data Hygiene / Reconciliation Audit Notes */}
            {selectedOrder.dataQualityIssues && selectedOrder.dataQualityIssues.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                <div className="font-semibold flex items-center space-x-1.5 mb-1">
                  <AlertCircle className="w-4 h-4 text-amber-400" />
                  <span>Automated Data Cleaning & Reconciliations Applied:</span>
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-amber-200/90 pl-1">
                  {selectedOrder.dataQualityIssues.map((issue, i) => (
                    <li key={i}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Footer actions */}
            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedOrder(null)}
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
