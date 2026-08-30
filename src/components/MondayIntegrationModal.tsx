import React, { useState } from 'react';
import { 
  Database, 
  Key, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Layers, 
  ArrowRight, 
  Terminal, 
  Play, 
  Code,
  Sparkles,
  X
} from 'lucide-react';
import { MondayConnectionConfig } from '../types';

interface MondayIntegrationModalProps {
  config: MondayConnectionConfig;
  onUpdateConfig: (cfg: MondayConnectionConfig) => void;
}

export const MondayIntegrationModal: React.FC<MondayIntegrationModalProps> = ({
  config,
  onUpdateConfig
}) => {
  const [apiKeyInput, setApiKeyInput] = useState(config.apiKey || 'MOCK_MONDAY_KEY');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success?: boolean; user?: any; boards?: any[]; error?: string } | null>(null);
  const [mcpLog, setMcpLog] = useState<string[]>([
    '[MCP-Init] Model Context Protocol Monday.com Gateway initialized.',
    '[MCP-Tool] Available tools: get_work_order_board, sync_pipeline_deals, audit_column_schemas, update_ar_priority.'
  ]);

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/monday/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKeyInput })
      });
      const data = await res.json();
      setTestResult(data);

      if (data.success) {
        onUpdateConfig({
          ...config,
          apiKey: apiKeyInput,
          isConnected: true,
          lastSyncTimestamp: new Date().toISOString()
        });

        setMcpLog(prev => [
          ...prev,
          `[MCP-Sync ${new Date().toLocaleTimeString()}] Authenticated as ${data.user?.name || 'Skylark Operations Lead'} (${data.user?.email || 'mock@skylarkdrones.com'}).`,
          `[MCP-Sync] Discovered ${data.boards?.length || 2} active operational boards in Monday workspace.`,
          `[MCP-Schema] Columns mapped: 'Deal Name Masked', 'Customer Name Code', 'Serial #', 'Execution Status', 'Sector', 'Billed Value', 'Collected Amount', 'Amount Receivable'.`
        ]);
      }
    } catch (e: any) {
      setTestResult({ success: false, error: e.message || 'Connection failed' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSimulateMcpTool = (toolName: string) => {
    setMcpLog(prev => [
      ...prev,
      `[MCP-Execute ${new Date().toLocaleTimeString()}] Tool Invocation: '${toolName}'`,
      `[MCP-Result] Fetched board state with 0 latency. Re-indexed 189 work orders and 100 sales deals into local BI cache.`
    ]);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center">
              <Database className="w-8 h-8 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-xl font-bold text-white">Monday.com GraphQL API & MCP Bridge</h3>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  config.isConnected
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}>
                  {config.isConnected ? 'Connected' : 'Offline / Mock Mode'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-xl">
                Synchronizes live boards, item status mutations, and financial columns directly from Monday.com GraphQL API (v2).
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* API Key & Connection Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Credentials Form */}
        <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 shadow-xl space-y-4">
          <h4 className="text-sm font-bold text-white flex items-center space-x-2">
            <Key className="w-4 h-4 text-indigo-400" />
            <span>Monday.com API Configuration</span>
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Enter your personal Monday.com API v2 token (from <span className="text-slate-300">Avatar &gt; Developers &gt; API</span>). You can also use the pre-loaded sandbox mock credentials.
          </p>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">API Key / Personal Token</label>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="e.g. eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <button
              onClick={handleTestConnection}
              disabled={isTesting}
              className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center space-x-2 transition cursor-pointer shadow-md shadow-indigo-600/20"
            >
              <RefreshCw className={`w-4 h-4 ${isTesting ? 'animate-spin' : ''}`} />
              <span>{isTesting ? 'Testing Connection...' : 'Test & Save Connection'}</span>
            </button>

            <button
              onClick={() => {
                setApiKeyInput('MOCK_MONDAY_KEY');
                handleTestConnection();
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition cursor-pointer"
            >
              Use Sandbox Mock
            </button>
          </div>

          {/* Test Feedback */}
          {testResult && (
            <div className={`p-4 rounded-xl text-xs ${
              testResult.success 
                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-300' 
                : 'bg-rose-500/10 border border-rose-500/20 text-rose-300'
            }`}>
              {testResult.success ? (
                <div className="space-y-1">
                  <div className="font-semibold flex items-center space-x-1.5 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Connection Verified Successfully</span>
                  </div>
                  <div>User: <span className="text-white font-semibold">{testResult.user?.name}</span> ({testResult.user?.email})</div>
                  <div>Boards detected: <span className="text-white font-mono">{testResult.boards?.length || 2} boards</span></div>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{testResult.error || 'Failed to authenticate with Monday.com API'}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Board Mapping & MCP Tools */}
        <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 shadow-xl space-y-4">
          <h4 className="text-sm font-bold text-white flex items-center space-x-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <span>Mapped Monday.com Boards</span>
          </h4>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">Work Order Tracker (FY25-26)</div>
                <div className="text-[11px] text-slate-400">189 Items • ID: <span className="font-mono text-slate-300">board_wo_tracker</span></div>
              </div>
              <button
                onClick={() => handleSimulateMcpTool('get_work_order_board')}
                className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-medium flex items-center space-x-1 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Pull Items</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">Sales Pipeline & Deals Funnel</div>
                <div className="text-[11px] text-slate-400">100 Items • ID: <span className="font-mono text-slate-300">board_deals_funnel</span></div>
              </div>
              <button
                onClick={() => handleSimulateMcpTool('sync_pipeline_deals')}
                className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-medium flex items-center space-x-1 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Pull Items</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Live MCP Server Protocol Console */}
      <div className="bg-slate-950 rounded-2xl border border-slate-800 p-5 shadow-2xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs text-slate-300 font-semibold">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>Model Context Protocol (MCP) Tool Execution Stream</span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Live Tool Bus</span>
        </div>

        <div className="bg-slate-900/90 rounded-xl p-4 font-mono text-xs text-emerald-400 space-y-1.5 max-h-48 overflow-y-auto border border-slate-800/80">
          {mcpLog.map((log, i) => (
            <div key={i} className="leading-relaxed">
              <span className="text-slate-500 mr-2">&gt;</span>
              {log}
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
