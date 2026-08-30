import React, { useState } from 'react';
import { 
  FileText, 
  Copy, 
  Check, 
  Send, 
  X, 
  ShieldAlert, 
  CheckCircle2, 
  TrendingUp, 
  Briefcase,
  RefreshCw
} from 'lucide-react';
import { LeadershipBriefing, DataQualityAudit } from '../types';

function formatSimpleINR(val: number): string {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
  return `₹${val.toLocaleString('en-IN')}`;
}

interface LeadershipBriefingModalProps {
  audit: DataQualityAudit;
  isOpen: boolean;
  onClose: () => void;
}

export const LeadershipBriefingModal: React.FC<LeadershipBriefingModalProps> = ({
  audit,
  isOpen,
  onClose
}) => {
  const [timeframe, setTimeframe] = useState('FY25-26 Q3/Q4');
  const [focusSector, setFocusSector] = useState('All Sectors');
  const [briefing, setBriefing] = useState<LeadershipBriefing | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedSlack, setCopiedSlack] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (!isOpen) return null;

  const handleGenerateBriefing = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeframe, sector: focusSector })
      });
      const data = await res.json();
      setBriefing(data);
    } catch (e) {
      console.error('Failed to generate briefing:', e);
    } finally {
      setIsGenerating(false);
    }
  };

  if (!briefing && !isGenerating) {
    handleGenerateBriefing();
  }

  const formatSlackMarkdown = () => {
    if (!briefing) return '';
    return `*Skylark Drones - ${briefing.title}*
_${briefing.period} | Generated: ${new Date(briefing.generatedAt).toLocaleDateString()}_

*Executive Summary:*
${briefing.executiveSummary}

*Key Highlights:*
${briefing.keyHighlights.map(h => `• ${h}`).join('\n')}

*Financial Snapshot:*
• Total Pipeline: *${formatSimpleINR(audit.kpiSummary.totalPipelineValue)}*
• Closed-Won Revenue: *${formatSimpleINR(audit.kpiSummary.totalWonValue)}* (Win Rate: ${audit.kpiSummary.winRatePercentage}%)
• Total Billed: *${formatSimpleINR(audit.kpiSummary.totalBilledValue)}*
• Cash Collected: *${formatSimpleINR(audit.kpiSummary.totalCollectedValue)}* (Efficiency: ${audit.kpiSummary.collectionEfficiencyPercentage}%)
• Net Receivables: *${formatSimpleINR(audit.kpiSummary.totalReceivableValue)}* (Priority AR: ${formatSimpleINR(briefing.arRecoveryPlan.priorityAccountsTotal)})

*Strategic Founder Action Items:*
${briefing.founderRecommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}
`;
  };

  const copyForSlack = () => {
    navigator.clipboard.writeText(formatSlackMarkdown());
    setCopiedSlack(true);
    setTimeout(() => setCopiedSlack(false), 2000);
  };

  const copyForEmail = () => {
    if (!briefing) return '';
    const emailBody = `Subject: Executive Business Intelligence Update - ${briefing.title}\n\n` + formatSlackMarkdown();
    navigator.clipboard.writeText(emailBody);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-black border border-neutral-800 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto text-neutral-200">
        
        {/* Header */}
        <div className="flex items-start justify-between border-b border-neutral-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-700 flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Executive Leadership Briefing Generator</h3>
              <p className="text-xs text-neutral-400">
                Synthesized board update from Monday.com pipeline & execution boards
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Generator Controls */}
        <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="text-xs">
              <label className="block text-[10px] text-neutral-400 mb-1">Timeframe</label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="bg-neutral-900 border border-neutral-700 text-white text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-neutral-500"
              >
                <option value="FY25-26 Q3/Q4">FY25-26 Q3/Q4</option>
                <option value="Current Month">Current Month</option>
                <option value="FY25 Full Year Outlook">FY25 Full Year Outlook</option>
              </select>
            </div>

            <div className="text-xs">
              <label className="block text-[10px] text-neutral-400 mb-1">Focus Sector</label>
              <select
                value={focusSector}
                onChange={(e) => setFocusSector(e.target.value)}
                className="bg-neutral-900 border border-neutral-700 text-white text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-neutral-500"
              >
                <option value="All Sectors">All Sectors</option>
                <option value="Renewables">Renewables Focus</option>
                <option value="Mining">Mining Focus</option>
                <option value="Powerline">Powerline Focus</option>
                <option value="Railways">Railways Focus</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleGenerateBriefing}
            disabled={isGenerating}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-white hover:bg-neutral-200 disabled:opacity-40 text-black text-xs font-semibold transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'Synthesizing...' : 'Regenerate Briefing'}</span>
          </button>
        </div>

        {/* Content Body */}
        {isGenerating ? (
          <div className="py-16 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-white animate-spin mx-auto" />
            <div className="text-sm font-semibold text-white">Synthesizing Executive Memo...</div>
            <p className="text-xs text-neutral-400">Analyzing work orders, pipeline conversions, and receivables...</p>
          </div>
        ) : briefing ? (
          <div className="space-y-6 text-xs sm:text-sm">
            
            {/* Title & Executive Summary */}
            <div className="p-5 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
              <h4 className="text-base font-bold text-white flex items-center space-x-2">
                <Briefcase className="w-4 h-4 text-neutral-300" />
                <span>{briefing.title}</span>
              </h4>
              <p className="text-neutral-300 leading-relaxed text-xs">
                {briefing.executiveSummary}
              </p>
            </div>

            {/* Key Highlights */}
            <div className="p-5 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
              <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>Key Business Highlights</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-neutral-300">
                {briefing.keyHighlights.map((hl, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* AR Recovery Action Plan */}
            <div className="p-5 rounded-xl bg-neutral-950 border border-amber-500/20 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-amber-400 flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Accounts Receivable Recovery Plan</span>
                </h4>
                <span className="font-mono font-bold text-amber-400 text-xs">
                  Priority AR: {formatSimpleINR(briefing.arRecoveryPlan.priorityAccountsTotal)}
                </span>
              </div>

              <div className="space-y-1.5">
                {briefing.arRecoveryPlan.topDebtors.map((deb, dIdx) => (
                  <div key={dIdx} className="flex items-center justify-between text-xs py-1 border-b border-neutral-900">
                    <span className="text-neutral-200">{deb.customer}</span>
                    <div className="flex items-center space-x-3">
                      <span className="font-mono text-amber-300 font-bold">{formatSimpleINR(deb.amount)}</span>
                      <span className="text-[10px] text-neutral-400">{deb.action}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Founder Strategic Recommendations */}
            <div className="p-5 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
              <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                <FileText className="w-4 h-4 text-sky-400" />
                <span>Founder & Executive Next Actions</span>
              </h4>
              <div className="space-y-2">
                {briefing.founderRecommendations.map((rec, rIdx) => (
                  <div key={rIdx} className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-200 flex items-start space-x-2">
                    <span className="font-bold text-sky-400">{rIdx + 1}.</span>
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        ) : null}

        {/* Footer Actions: Copy for Slack / Email */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-800">
          <div className="flex items-center space-x-2">
            <button
              onClick={copyForSlack}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold border border-neutral-800 transition cursor-pointer"
            >
              {copiedSlack ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSlack ? 'Copied for Slack!' : 'Copy for Slack'}</span>
            </button>

            <button
              onClick={copyForEmail}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold border border-neutral-800 transition cursor-pointer"
            >
              {copiedEmail ? <Check className="w-3.5 h-3.5 text-white" /> : <Send className="w-3.5 h-3.5" />}
              <span>{copiedEmail ? 'Copied Email Draft!' : 'Copy Email Memo'}</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};

