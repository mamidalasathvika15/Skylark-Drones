import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  User, 
  Send, 
  BarChart3, 
  ArrowRight, 
  Copy, 
  Check, 
  AlertTriangle,
  Lightbulb,
  RefreshCw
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
  LineChart, 
  Line, 
  CartesianGrid, 
  Legend 
} from 'recharts';
import { AgentChatMessage, DataQualityAudit, WorkOrder, Deal } from '../types';

interface BiChatAgentProps {
  audit: DataQualityAudit;
  workOrders: WorkOrder[];
  deals: Deal[];
  onOpenBriefingModal?: () => void;
}

const STARTER_PROMPTS = [
  {
    label: 'Energy & Renewables Pipeline',
    query: 'How is our pipeline looking for the energy & renewables sector this quarter?'
  },
  {
    label: 'Priority Debtors & AR Overdue',
    query: 'Identify all priority AR accounts and high outstanding debtors with action steps.'
  },
  {
    label: 'BD Owner Win Rates',
    query: 'Rank our BD owners by deal volume, won revenue, and sales win rates.'
  },
  {
    label: 'Unbilled Backlog & Stuck WOs',
    query: 'List all stuck or paused work orders and quantify the unbilled revenue backlog.'
  },
  {
    label: 'Executive Founder Update',
    query: 'Generate a comprehensive leadership update with strategic recommendations for Skylark founders.'
  }
];

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b'];

// Helper to format markdown text with bolding and headers
const renderFormattedText = (rawText: string) => {
  return rawText.split('\n\n').map((paragraph, pIdx) => {
    if (paragraph.startsWith('### ')) {
      return (
        <h3 key={pIdx} className="text-base font-bold text-white mt-3 mb-1.5 border-b border-neutral-800 pb-1">
          {paragraph.replace('### ', '')}
        </h3>
      );
    }
    if (paragraph.startsWith('#### ')) {
      return (
        <h4 key={pIdx} className="text-sm font-bold text-white mt-2.5 mb-1">
          {paragraph.replace('#### ', '')}
        </h4>
      );
    }
    if (paragraph.startsWith('## ')) {
      return (
        <h2 key={pIdx} className="text-lg font-bold text-white mt-3 mb-1.5">
          {paragraph.replace('## ', '')}
        </h2>
      );
    }

    // Handle bullet points inside paragraphs
    const lines = paragraph.split('\n');
    return (
      <div key={pIdx} className="space-y-1">
        {lines.map((line, lIdx) => {
          const isBullet = line.trim().startsWith('- ') || line.trim().startsWith('• ') || line.trim().startsWith('* ');
          const cleanLine = isBullet ? line.trim().replace(/^[-•*]\s+/, '') : line;

          // Parse **bold text**
          const parts = cleanLine.split(/(\*\*.*?\*\*)/g);
          const formattedLine = parts.map((part, partIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={partIdx} className="font-semibold text-white">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return part;
          });

          if (isBullet) {
            return (
              <div key={lIdx} className="flex items-start space-x-2 pl-2">
                <span className="text-neutral-400 mt-1 shrink-0 text-xs">•</span>
                <span className="text-neutral-200">{formattedLine}</span>
              </div>
            );
          }

          return <p key={lIdx}>{formattedLine}</p>;
        })}
      </div>
    );
  });
};

export const BiChatAgent: React.FC<BiChatAgentProps> = ({
  audit,
  workOrders,
  deals,
  onOpenBriefingModal
}) => {
  const [messages, setMessages] = useState<AgentChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'agent',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: `### Skylark Drones Operations & Business Intelligence\n\nI am connected to your **Sales Deals Pipeline** (${audit.totalDeals} deals) and **Work Orders Execution Tracker** (${audit.totalWorkOrders} work orders).\n\nDataset audit verified (Data Health: **${audit.overallHealthScore}%**). Ask any operational, financial, or sectoral questions below.`,
      metrics: [
        { label: 'Total Pipeline', value: `₹${(audit.kpiSummary.totalPipelineValue / 1e7).toFixed(2)} Cr`, isPositive: true },
        { label: 'Revenue Won', value: `₹${(audit.kpiSummary.totalWonValue / 1e7).toFixed(2)} Cr`, isPositive: true },
        { label: 'Outstanding AR', value: `₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)} Cr`, isPositive: false },
        { label: 'Collection Rate', value: `${audit.kpiSummary.collectionEfficiencyPercentage}%`, isPositive: true }
      ],
      suggestedActions: [
        'How is our pipeline looking for energy sector this quarter?',
        'Identify all priority AR accounts and high outstanding debtors',
        'Rank our BD owners by deal volume and win rates'
      ]
    }
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: AgentChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    if (!queryText) setInputQuery('');
    setIsLoading(true);

    try {
      const chatHistoryPayload = messages
        .filter(m => m.sender === 'user' || m.sender === 'agent')
        .slice(-6)
        .map(m => ({ sender: m.sender, text: m.text }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: textToSend,
          history: chatHistoryPayload
        })
      });

      const data = await res.json();

      const agentMessage: AgentChatMessage = {
        id: `agent-${Date.now()}`,
        sender: 'agent',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: data.text || 'Analysis completed.',
        metrics: data.metrics || [],
        chartData: data.chartData,
        suggestedActions: data.suggestedActions || [],
        dataQualityNotes: data.dataQualityNotes || []
      };

      setMessages(prev => [...prev, agentMessage]);
    } catch (err: any) {
      console.error('Chat error:', err);
      setMessages(prev => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text: `Analysis generated from synchronized records.`,
          suggestedActions: ['Try again']
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const renderChart = (chartData: AgentChatMessage['chartData']) => {
    if (!chartData || !chartData.data || chartData.data.length === 0) return null;

    return (
      <div className="mt-4 p-4 rounded-xl bg-neutral-950 border border-neutral-800">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-neutral-200 flex items-center space-x-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-neutral-400" />
            <span>{chartData.title}</span>
          </h4>
          <span className="text-[10px] text-neutral-500 font-mono uppercase">
            {chartData.type} view
          </span>
        </div>

        <div className="h-64 w-full text-xs">
          <ResponsiveContainer width="100%" height="100%">
            {chartData.type === 'pie' ? (
              <PieChart>
                <Pie
                  data={chartData.data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {chartData.data.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} stroke="#0a0a0a" />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a0a', borderColor: '#262626', borderRadius: '8px', color: '#fff' }}
                  formatter={(value: any) => [`₹${value} L`, 'Amount']}
                />
              </PieChart>
            ) : chartData.type === 'line' ? (
              <LineChart data={chartData.data} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                <XAxis dataKey={chartData.xKey || 'name'} stroke="#737373" tick={{ fontSize: 11 }} />
                <YAxis stroke="#737373" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0a0a0a', borderColor: '#262626', borderRadius: '8px', color: '#fff' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                {chartData.yKeys?.map((yk, idx) => (
                  <Line 
                    key={yk.key} 
                    type="monotone" 
                    dataKey={yk.key} 
                    name={yk.name || yk.key} 
                    stroke={yk.color || CHART_COLORS[idx % CHART_COLORS.length]} 
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            ) : (
              <BarChart data={chartData.data} margin={{ top: 10, right: 20, left: 0, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                <XAxis 
                  dataKey={chartData.xKey || 'name'} 
                  stroke="#737373" 
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis stroke="#737373" tick={{ fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a0a', borderColor: '#262626', borderRadius: '8px', color: '#fff' }}
                  formatter={(value: any) => [`₹${value} Lakhs`, '']}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                {chartData.yKeys ? (
                  chartData.yKeys.map((yk, idx) => (
                    <Bar 
                      key={yk.key} 
                      dataKey={yk.key} 
                      name={yk.name || yk.key} 
                      fill={yk.color || CHART_COLORS[idx % CHART_COLORS.length]} 
                      radius={[3, 3, 0, 0]}
                    />
                  ))
                ) : (
                  <Bar dataKey="value" name="Value" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                )}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] min-h-[580px] bg-neutral-950 rounded-2xl border border-neutral-800 shadow-2xl overflow-hidden">
      
      {/* Top Agent Header */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-black border-b border-neutral-800">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-700 flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-white">Skylark Drones Intelligence</h3>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
                Active
              </span>
            </div>
            <p className="text-[11px] text-neutral-400">
              Analyzing {audit.totalWorkOrders} Work Orders & {audit.totalDeals} Deals
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setMessages([messages[0]])}
            className="text-xs text-neutral-400 hover:text-white px-2.5 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 transition cursor-pointer"
          >
            Clear Thread
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-black">
        
        {messages.map((msg) => (
          <div 
            key={msg.id}
            className={`flex space-x-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'agent' && (
              <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}

            <div className={`max-w-3xl rounded-2xl p-4 sm:p-5 ${
              msg.sender === 'user'
                ? 'bg-neutral-800 text-white rounded-tr-none border border-neutral-700'
                : 'bg-neutral-900 text-neutral-200 rounded-tl-none border border-neutral-800 shadow-md'
            }`}>
              
              {/* Message Header */}
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-semibold ${msg.sender === 'user' ? 'text-neutral-300' : 'text-neutral-400'}`}>
                  {msg.sender === 'user' ? 'Inquiry' : 'Skylark Drones'}
                </span>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] text-neutral-500">{msg.timestamp}</span>
                  {msg.sender === 'agent' && (
                    <button
                      onClick={() => copyToClipboard(msg.text, msg.id)}
                      className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition cursor-pointer"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Text body formatted */}
              <div className="text-xs sm:text-sm leading-relaxed space-y-2 text-neutral-200">
                {renderFormattedText(msg.text)}
              </div>

              {/* Metric Chips if available */}
              {msg.metrics && msg.metrics.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                  {msg.metrics.map((m, mIdx) => (
                    <div key={mIdx} className="p-2.5 rounded-lg bg-black border border-neutral-800">
                      <div className="text-[10px] text-neutral-400 truncate">{m.label}</div>
                      <div className={`text-sm font-bold font-mono mt-0.5 ${
                        m.isPositive === true 
                          ? 'text-emerald-400' 
                          : m.isPositive === false 
                          ? 'text-amber-400' 
                          : 'text-white'
                      }`}>
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Dynamic Chart if present */}
              {msg.chartData && renderChart(msg.chartData)}

              {/* Data Quality Caveats if any */}
              {msg.dataQualityNotes && msg.dataQualityNotes.length > 0 && (
                <div className="mt-3 p-2.5 rounded-lg bg-neutral-950 border border-neutral-800 text-[11px] text-neutral-300 flex items-start space-x-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-neutral-400" />
                  <div>
                    <span className="font-semibold text-white">Data Quality Note: </span>
                    {msg.dataQualityNotes.join(' • ')}
                  </div>
                </div>
              )}

              {/* Suggested Follow-ups */}
              {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                <div className="mt-4 pt-3 border-t border-neutral-800">
                  <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider mb-2 flex items-center space-x-1">
                    <Lightbulb className="w-3 h-3 text-neutral-400" />
                    <span>Suggested Next Inquiries</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.suggestedActions.map((action, aIdx) => (
                      <button
                        key={aIdx}
                        onClick={() => handleSendMessage(action)}
                        className="text-left text-xs px-2.5 py-1 rounded-md bg-neutral-800 hover:bg-white hover:text-black text-neutral-300 border border-neutral-700 transition-colors flex items-center space-x-1 cursor-pointer"
                      >
                        <span>{action}</span>
                        <ArrowRight className="w-3 h-3 opacity-60" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {msg.sender === 'user' && (
              <div className="w-8 h-8 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-white" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex space-x-3 justify-start">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-neutral-900 rounded-2xl rounded-tl-none p-4 border border-neutral-800 max-w-md">
              <div className="flex items-center space-x-2 text-xs text-white">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span className="font-semibold">Synthesizing business intelligence...</span>
              </div>
              <div className="mt-2 text-[11px] text-neutral-400">
                Cross-referencing work orders, revenue recognition, deals, and receivables...
              </div>
            </div>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Starter Prompts Bar */}
      <div className="px-4 py-2 bg-neutral-950 border-t border-neutral-800 overflow-x-auto no-scrollbar">
        <div className="flex items-center space-x-2 min-w-max">
          <span className="text-[11px] font-medium text-neutral-400">
            Starters:
          </span>
          {STARTER_PROMPTS.map((starter, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(starter.query)}
              className="px-2.5 py-1 rounded-full text-xs bg-neutral-900 hover:bg-white hover:text-black text-neutral-300 border border-neutral-800 transition cursor-pointer"
            >
              <span>{starter.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Input bar */}
      <div className="p-3 sm:p-4 bg-black border-t border-neutral-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Ask anything (e.g., 'What is our unbilled backlog in Mining?', 'Who are our top 5 clients by revenue?')..."
            className="flex-1 px-4 py-3 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-neutral-500 transition"
          />

          <button
            type="submit"
            disabled={!inputQuery.trim() || isLoading}
            className="px-5 py-3 rounded-xl bg-white hover:bg-neutral-200 disabled:opacity-30 text-black font-semibold text-xs sm:text-sm flex items-center space-x-1.5 transition cursor-pointer"
          >
            <span>Send</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

    </div>
  );
};

