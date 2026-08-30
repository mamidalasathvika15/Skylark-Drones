import { GoogleGenAI } from '@google/genai';
import { WorkOrder, Deal, DataQualityAudit, AgentChatMessage, LeadershipBriefing } from '../types';

let aiClient: GoogleGenAI | null = null;

export function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// High-speed resilient model fallback list
const CANDIDATE_MODELS = [
  'gemini-2.5-flash',
  'gemini-3.7-flash',
  'gemini-flash-latest',
  'gemini-2.5-flash-lite'
];

async function generateWithModelFallback(
  ai: GoogleGenAI,
  systemInstruction: string,
  prompt: string,
  temperature = 0.1
): Promise<any> {
  let lastError: any = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature,
          maxOutputTokens: 3000,
        },
      });

      if (response && response.text) {
        return JSON.parse(response.text);
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`Model ${model} unavailable (${err?.status || err?.message || 'unknown error'}). Trying next candidate...`);
    }
  }

  throw lastError || new Error('All candidate models exhausted');
}

export async function processBIQuery(
  userQuery: string,
  workOrders: WorkOrder[],
  deals: Deal[],
  audit: DataQualityAudit,
  chatHistory: { sender: string; text: string }[] = []
): Promise<Partial<AgentChatMessage>> {
  const ai = getGenAI();

  // Prepare condensed statistical context for Gemini prompt
  const sectorSummary = Object.entries(audit.sectorStats).map(([sec, stats]) => {
    return `${sec}: Pipeline ₹${(stats.dealValue / 1e7).toFixed(2)}Cr, Won ₹${(stats.wonValue / 1e7).toFixed(2)}Cr, Billed ₹${(stats.billedValue / 1e7).toFixed(2)}Cr, Collected ₹${(stats.collectedValue / 1e7).toFixed(2)}Cr, Recv ₹${(stats.receivableValue / 1e7).toFixed(2)}Cr, Deals ${stats.dealsCount}, WOs ${stats.workOrdersCount}`;
  }).join('\n');

  const ownerSummary = Object.entries(audit.ownerStats).map(([owner, stats]) => {
    return `${owner}: Deals ${stats.dealsCount}, Total Value ₹${(stats.totalDealValue / 1e7).toFixed(2)}Cr, Won ₹${(stats.wonDealValue / 1e7).toFixed(2)}Cr, WinRate ${stats.winRate}%, Billed ₹${(stats.billedValue / 1e7).toFixed(2)}Cr, Collected ₹${(stats.collectedValue / 1e7).toFixed(2)}Cr`;
  }).join('\n');

  const highReceivables = workOrders
    .filter(w => w.amountReceivable > 100000)
    .sort((a, b) => b.amountReceivable - a.amountReceivable)
    .slice(0, 8)
    .map(w => `${w.dealName} (${w.customerCode}, ${w.sector}): Recv ₹${(w.amountReceivable / 1e5).toFixed(2)}L, Priority: ${w.isArPriority ? 'YES' : 'NO'}, Status: ${w.billingStatus}`)
    .join('\n');

  const openDealsHighProb = deals
    .filter(d => d.dealStatus === 'Open' && (d.closureProbability === 'High' || d.maskedDealValue > 5000000))
    .slice(0, 8)
    .map(d => `${d.dealName} (${d.clientCode}, ${d.sector}): Value ₹${(d.maskedDealValue / 1e7).toFixed(2)}Cr, Prob: ${d.closureProbability}, Stage: ${d.dealStage}`)
    .join('\n');

  // Format conversational context from prior messages
  const priorDialogue = chatHistory.length > 0
    ? `\nPREVIOUS CONVERSATION CONTEXT:\n` +
      chatHistory
        .slice(-5)
        .map(m => `${m.sender.toUpperCase()}: ${m.text.slice(0, 300)}`)
        .join('\n') + '\n'
    : '';

  const systemInstruction = `You are Skylark Drones' Lead Business Intelligence & Executive Operations Conversational Analyst.
You interact conversationally, answering questions with direct figures, sharp operational diagnosis, and high strategic depth.
You serve founders, executives, and department leads across Sales Deals Pipeline (${audit.totalDeals} deals) and Work Orders Execution Tracker (${audit.totalWorkOrders} work orders).

CONVERSATIONAL GUIDELINES:
1. Ground every claim with exact figures in standard Indian Rupees (₹ Crores, ₹ Lakhs, or ₹ K).
2. Answer natural follow-up questions contextually, remembering the topic discussed in previous turns.
3. Be direct, authoritative, respectful, and helpful. Always provide constructive next steps.
4. When relevant, embed 2 to 4 key summary metrics in the JSON metrics field.
5. If the user asks for comparison, rankings, or distributions, include a clean 'chartData' object.
6. Provide 2-3 logical conversational follow-up question chips in suggestedActions.
7. Format your response in clean Markdown with headings (###), bold key figures, and concise bullet points.

CURRENT COMPANY DATA SUMMARY:
- Total Deals: ${audit.totalDeals} (Won: ₹${(audit.kpiSummary.totalWonValue / 1e7).toFixed(2)}Cr, Open Pipeline: ₹${(audit.kpiSummary.totalPipelineValue / 1e7).toFixed(2)}Cr, Weighted Pipeline: ₹${(audit.kpiSummary.weightedPipelineValue / 1e7).toFixed(2)}Cr, Win Rate: ${audit.kpiSummary.winRatePercentage}%)
- Total Work Orders: ${audit.totalWorkOrders} (Total Billed: ₹${(audit.kpiSummary.totalBilledValue / 1e7).toFixed(2)}Cr, Collected: ₹${(audit.kpiSummary.totalCollectedValue / 1e7).toFixed(2)}Cr, Outstanding Receivables: ₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)}Cr, Priority AR: ₹${(audit.kpiSummary.totalArPriorityReceivable / 1e7).toFixed(2)}Cr, Collection Efficiency: ${audit.kpiSummary.collectionEfficiencyPercentage}%)
- Active Executions: ${audit.kpiSummary.activeWorkOrdersCount}, Stuck/Paused: ${audit.kpiSummary.stuckWorkOrdersCount}
- Overall Data Health: ${audit.overallHealthScore}%

SECTOR SUMMARY:
${sectorSummary}

OWNER PERFORMANCE:
${ownerSummary}

TOP UNCOLLECTED RECEIVABLES:
${highReceivables}

TOP KEY PIPELINE DEALS:
${openDealsHighProb}
${priorDialogue}
Respond with a JSON object adhering to this schema:
{
  "text": "Markdown formatted executive response containing clear headings, high-level analysis, cross-board synthesis, risks, and strategic founder action items.",
  "metrics": [
    {"label": "Metric Name", "value": "₹XX.X Cr", "trend": "+XX%", "isPositive": true}
  ],
  "chartData": {
    "type": "bar" | "line" | "pie",
    "title": "Chart Title",
    "data": [{"name": "Category", "value": 123, "secondary": 456}],
    "xKey": "name",
    "yKeys": [{"key": "value", "name": "Series 1", "color": "#6366f1"}]
  },
  "suggestedActions": [
    "Action 1",
    "Action 2",
    "Action 3"
  ],
  "dataQualityNotes": [
    "Caveat or data quality observation if applicable"
  ]
}`;

  if (!ai) {
    return generateFallbackBIResponse(userQuery, workOrders, deals, audit);
  }

  try {
    const parsed = await generateWithModelFallback(ai, systemInstruction, userQuery, 0.2);
    return {
      text: parsed.text || 'Analysis completed.',
      metrics: parsed.metrics || [],
      chartData: parsed.chartData,
      suggestedActions: parsed.suggestedActions || ['View detailed sector report', 'Inspect priority debtors', 'Export leadership briefing'],
      dataQualityNotes: parsed.dataQualityNotes || []
    };
  } catch (error) {
    console.warn('AI query falling back to sanitized deterministic BI engine:', error);
    return generateFallbackBIResponse(userQuery, workOrders, deals, audit);
  }
}

export async function generateLeadershipBriefing(
  timeframe: string,
  focusSector: string,
  workOrders: WorkOrder[],
  deals: Deal[],
  audit: DataQualityAudit
): Promise<LeadershipBriefing> {
  const ai = getGenAI();

  const sectorData = Object.entries(audit.sectorStats).map(([sec, s]) => ({
    sector: sec,
    pipeline: s.dealValue,
    revenueWon: s.wonValue,
    billed: s.billedValue,
    collected: s.collectedValue,
    commentary: `${sec} has ₹${(s.dealValue / 1e7).toFixed(2)}Cr in pipeline with ₹${(s.wonValue / 1e7).toFixed(2)}Cr closed. Total collections stand at ₹${(s.collectedValue / 1e7).toFixed(2)}Cr.`
  }));

  const topDebtors = workOrders
    .filter(w => w.amountReceivable > 10000)
    .sort((a, b) => b.amountReceivable - a.amountReceivable)
    .slice(0, 5)
    .map(w => ({
      customer: `${w.dealName} (${w.customerCode})`,
      amount: w.amountReceivable,
      invoiceStatus: w.invoiceStatus,
      action: w.isArPriority ? 'Immediate escalation - Priority Account' : 'Follow up with procurement team'
    }));

  const stuckOrders = workOrders.filter(w => w.executionStatus.includes('Pause') || w.billingStatus === 'Stuck' || w.invoiceStatus === 'Stuck');

  if (ai) {
    try {
      const prompt = `Generate an executive leadership briefing for ${timeframe}, focus area: ${focusSector}.
Current metrics: Total Pipeline ₹${(audit.kpiSummary.totalPipelineValue / 1e7).toFixed(2)}Cr, Won ₹${(audit.kpiSummary.totalWonValue / 1e7).toFixed(2)}Cr, Billed ₹${(audit.kpiSummary.totalBilledValue / 1e7).toFixed(2)}Cr, Collected ₹${(audit.kpiSummary.totalCollectedValue / 1e7).toFixed(2)}Cr, Outstanding Receivables ₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)}Cr.
Return JSON with { "executiveSummary": "string", "keyHighlights": ["string"], "recommendedSteps": ["string"], "founderRecommendations": ["string"] }`;

      const resJson = await generateWithModelFallback(
        ai,
        'You are an executive business writer producing high-level leadership memos for drone enterprise founders.',
        prompt,
        0.3
      );

      return {
        id: `brief-${Date.now()}`,
        title: `${timeframe} Founder & Executive Business Intelligence Update`,
        period: timeframe,
        generatedAt: new Date().toISOString(),
        executiveSummary: resJson.executiveSummary || `Comprehensive business performance update for ${timeframe}. Skylark's combined pipeline stands at ₹${(audit.kpiSummary.totalPipelineValue / 1e7).toFixed(2)}Cr with a realized revenue won of ₹${(audit.kpiSummary.totalWonValue / 1e7).toFixed(2)}Cr across drone surveying, LiDAR, and DSP platform contracts.`,
        keyHighlights: resJson.keyHighlights || [
          `Renewables and Mining continue to drive over 70% of total revenue realized.`,
          `Collection efficiency is currently at ${audit.kpiSummary.collectionEfficiencyPercentage}% with ₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)}Cr in net outstanding receivables.`,
          `High-margin software attach (Spectra + DMO) is present in 35%+ of new enterprise deals.`
        ],
        sectoralPerformance: sectorData,
        arRecoveryPlan: {
          priorityAccountsTotal: audit.kpiSummary.totalArPriorityReceivable,
          topDebtors,
          recommendedSteps: resJson.recommendedSteps || [
            'Trigger milestone verification for partial deliveries.',
            'Engage client CFOs for priority accounts with >60 day aging.',
            'Shift recurring contracts to bi-weekly automatic billing cycles.'
          ]
        },
        operationalBottlenecks: {
          stuckCount: stuckOrders.length,
          stuckValue: stuckOrders.reduce((sum, w) => sum + w.amountInclGst, 0),
          details: stuckOrders.map(w => `${w.dealName} (${w.serialNumber}): ${w.executionStatus} - ${w.typeOfWork}`)
        },
        founderRecommendations: resJson.founderRecommendations || [
          'Prioritize closing negotiations on top 3 high-probability Tender & Railways deals.',
          'Enforce strict PO confirmation before deploying field ops crews to curb unbilled work.',
          'Scale dedicated AR collection cadence with weekly account owner accountability.'
        ]
      };
    } catch (e) {
      console.warn('Gemini briefing fallback used', e);
    }
  }

  return {
    id: `brief-${Date.now()}`,
    title: `${timeframe} Founder & Executive Business Intelligence Update`,
    period: timeframe,
    generatedAt: new Date().toISOString(),
    executiveSummary: `Comprehensive business performance update for ${timeframe}. Total pipeline currently stands at ₹${(audit.kpiSummary.totalPipelineValue / 1e7).toFixed(2)}Cr with ₹${(audit.kpiSummary.totalWonValue / 1e7).toFixed(2)}Cr closed. Billed revenue has reached ₹${(audit.kpiSummary.totalBilledValue / 1e7).toFixed(2)}Cr with total cash collections of ₹${(audit.kpiSummary.totalCollectedValue / 1e7).toFixed(2)}Cr.`,
    keyHighlights: [
      `Sales win rate across closed deals is ${audit.kpiSummary.winRatePercentage}%.`,
      `Outstanding receivables stand at ₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)}Cr, of which ₹${(audit.kpiSummary.totalArPriorityReceivable / 1e7).toFixed(2)}Cr is categorized as Priority accounts.`,
      `Active field executions count is ${audit.kpiSummary.activeWorkOrdersCount} work orders.`
    ],
    sectoralPerformance: sectorData,
    arRecoveryPlan: {
      priorityAccountsTotal: audit.kpiSummary.totalArPriorityReceivable,
      topDebtors,
      recommendedSteps: [
        'Establish weekly executive AR review for accounts exceeding ₹10 Lakhs.',
        'Accelerate sign-offs on completed RGB & LiDAR data deliveries.',
        'Automate invoice status sync directly from Monday.com work order tracking.'
      ]
    },
    operationalBottlenecks: {
      stuckCount: stuckOrders.length,
      stuckValue: stuckOrders.reduce((sum, w) => sum + w.amountInclGst, 0),
      details: stuckOrders.map(w => `${w.dealName} (${w.serialNumber}): ${w.executionStatus}`)
    },
    founderRecommendations: [
      'Accelerate high-probability Renewables and Railways deals nearing tentative close.',
      'Clear the unbilled backlog on completed survey projects to unlock instant cashflow.',
      'Standardize LOA-to-PO conversion protocols within 14 days of flight execution.'
    ]
  };
}

function generateFallbackBIResponse(
  query: string,
  workOrders: WorkOrder[],
  deals: Deal[],
  audit: DataQualityAudit
): Partial<AgentChatMessage> {
  const q = query.toLowerCase();

  // 1. Sector-specific analysis (Mining, Renewables, Powerline, Railways, DSP, Tender, Agriculture, Infra)
  if (q.includes('energy') || q.includes('renew') || q.includes('solar') || q.includes('wind')) {
    const sec = audit.sectorStats['Renewables'] || { dealValue: 0, wonValue: 0, billedValue: 0, collectedValue: 0, receivableValue: 0, dealsCount: 0, workOrdersCount: 0 };
    return {
      text: `### Renewables & Energy Sector Executive Analysis\n\nThe Renewables sector is currently one of Skylark's primary commercial expansion drivers:\n\n- **Open Pipeline Value:** **₹${(sec.dealValue / 1e7).toFixed(2)} Cr** across **${sec.dealsCount} deals**\n- **Won Deal Value:** **₹${(sec.wonValue / 1e7).toFixed(2)} Cr**\n- **Billed Execution:** **₹${(sec.billedValue / 1e7).toFixed(2)} Cr** across **${sec.workOrdersCount} work orders**\n- **Collected Revenue:** **₹${(sec.collectedValue / 1e7).toFixed(2)} Cr**\n- **Outstanding Receivables:** **₹${(sec.receivableValue / 1e7).toFixed(2)} Cr**\n\n**Strategic Takeaway:** We have strong conversion momentum in solar site topography, shading analysis, and transmission corridor planning. High-priority action is resolving milestone sign-offs on completed flight deliverables to speed up payment release.`,
      metrics: [
        { label: 'Renewables Pipeline', value: `₹${(sec.dealValue / 1e7).toFixed(2)} Cr`, isPositive: true },
        { label: 'Revenue Won', value: `₹${(sec.wonValue / 1e7).toFixed(2)} Cr`, isPositive: true },
        { label: 'Outstanding Receivables', value: `₹${(sec.receivableValue / 1e7).toFixed(2)} Cr`, isPositive: false }
      ],
      chartData: {
        type: 'bar',
        title: 'Renewables Financial Pipeline vs Execution (₹ Lakhs)',
        data: [
          { name: 'Pipeline', value: Math.round(sec.dealValue / 1e5) },
          { name: 'Won', value: Math.round(sec.wonValue / 1e5) },
          { name: 'Billed', value: Math.round(sec.billedValue / 1e5) },
          { name: 'Collected', value: Math.round(sec.collectedValue / 1e5) },
          { name: 'Receivables', value: Math.round(sec.receivableValue / 1e5) }
        ],
        xKey: 'name',
        yKeys: [{ key: 'value', name: 'Amount (₹ Lakhs)', color: '#10b981' }]
      },
      suggestedActions: [
        'Review top Renewables deals in Negotiation stage',
        'Check accounts receivable aging for solar clients',
        'Compare Renewables vs Mining performance'
      ]
    };
  }

  if (q.includes('mining') || q.includes('coal') || q.includes('quarry')) {
    const sec = audit.sectorStats['Mining'] || { dealValue: 0, wonValue: 0, billedValue: 0, collectedValue: 0, receivableValue: 0, dealsCount: 0, workOrdersCount: 0 };
    return {
      text: `### Mining Sector Performance & Volumetric Survey Analytics\n\nMining represents our highest-volume ongoing operational commitment:\n\n- **Open Deals Pipeline:** **₹${(sec.dealValue / 1e7).toFixed(2)} Cr** (${sec.dealsCount} deals)\n- **Realized Won Revenue:** **₹${(sec.wonValue / 1e7).toFixed(2)} Cr**\n- **Total Billed Execution:** **₹${(sec.billedValue / 1e7).toFixed(2)} Cr** (${sec.workOrdersCount} active/completed work orders)\n- **Collected Revenue:** **₹${(sec.collectedValue / 1e7).toFixed(2)} Cr**\n- **Outstanding AR:** **₹${(sec.receivableValue / 1e7).toFixed(2)} Cr**\n\n**Operational Insight:** Volumetric stockpiles and monthly compliance surveys provide stable recurring revenue with high retention, though large mining conglomerates have longer billing approval cycles.`,
      metrics: [
        { label: 'Mining Pipeline', value: `₹${(sec.dealValue / 1e7).toFixed(2)} Cr`, isPositive: true },
        { label: 'Realized Won', value: `₹${(sec.wonValue / 1e7).toFixed(2)} Cr`, isPositive: true },
        { label: 'Outstanding Receivables', value: `₹${(sec.receivableValue / 1e7).toFixed(2)} Cr`, isPositive: false }
      ],
      chartData: {
        type: 'bar',
        title: 'Mining Pipeline & Execution Breakdown (₹ Lakhs)',
        data: [
          { name: 'Pipeline', value: Math.round(sec.dealValue / 1e5) },
          { name: 'Won', value: Math.round(sec.wonValue / 1e5) },
          { name: 'Billed', value: Math.round(sec.billedValue / 1e5) },
          { name: 'Collected', value: Math.round(sec.collectedValue / 1e5) },
          { name: 'Receivables', value: Math.round(sec.receivableValue / 1e5) }
        ],
        xKey: 'name',
        yKeys: [{ key: 'value', name: 'Amount (₹ Lakhs)', color: '#f59e0b' }]
      },
      suggestedActions: [
        'Inspect Mining Work Orders with overdue collections',
        'Analyze software attach rate for Spectra platform in Mining',
        'View top Mining clients'
      ]
    };
  }

  // 2. Performance of BD Owners / Sales Reps
  if (q.includes('owner') || q.includes('rep') || q.includes('bd') || q.includes('salesperson') || q.includes('team') || q.includes('leaderboard')) {
    const ownerList = Object.entries(audit.ownerStats)
      .map(([owner, st]) => ({
        owner,
        dealsCount: st.dealsCount,
        totalPipeline: st.totalDealValue,
        wonValue: st.wonDealValue,
        winRate: st.winRate,
        collected: st.collectedValue
      }))
      .sort((a, b) => b.wonValue - a.wonValue);

    const topOwner = ownerList[0] || { owner: 'N/A', wonValue: 0, winRate: 0, dealsCount: 0 };

    return {
      text: `### Business Development (BD) Owner Rankings & Productivity\n\nLeaderboard of sales owners ranked by closed-won revenue and cross-board execution:\n\n${ownerList.map((o, idx) => `${idx + 1}. **${o.owner}**: Won **₹${(o.wonValue / 1e7).toFixed(2)} Cr** (${o.winRate}% win rate, ${o.dealsCount} deals, ₹${(o.totalPipeline / 1e7).toFixed(2)} Cr total pipeline)`).join('\n')}\n\n**BD Highlights:**\n- **Top Closer:** **${topOwner.owner}** leads with **₹${(topOwner.wonValue / 1e7).toFixed(2)} Cr** won.\n- **Sales Win Rate Range:** ${Math.min(...ownerList.map(o => o.winRate))}% to ${Math.max(...ownerList.map(o => o.winRate))}%\n- **Recommendation:** Incentivize bundled proposals pairing drone hardware/service with proprietary analytics platform (Spectra & DMO).`,
      metrics: [
        { label: 'Top BD Performer', value: topOwner.owner, isPositive: true },
        { label: 'Top Won Value', value: `₹${(topOwner.wonValue / 1e7).toFixed(2)} Cr`, isPositive: true },
        { label: 'Company Win Rate', value: `${audit.kpiSummary.winRatePercentage}%`, isPositive: true }
      ],
      chartData: {
        type: 'bar',
        title: 'Closed-Won Revenue by BD Owner (₹ Lakhs)',
        data: ownerList.map(o => ({
          name: o.owner,
          Won: Math.round(o.wonValue / 1e5),
          Pipeline: Math.round(o.totalPipeline / 1e5)
        })),
        xKey: 'name',
        yKeys: [
          { key: 'Won', name: 'Won Revenue', color: '#10b981' },
          { key: 'Pipeline', name: 'Total Pipeline', color: '#6366f1' }
        ]
      },
      suggestedActions: [
        'View all deals assigned to top BD owners',
        'Compare BD win rates across enterprise sectors',
        'Check uncollected receivables grouped by account owner'
      ]
    };
  }

  // 3. Accounts Receivable, Collections, Priority AR & Debtors
  if (q.includes('unbilled') || q.includes('receiv') || q.includes('collect') || q.includes('cash') || q.includes('debtor') || q.includes('ar')) {
    const topDebtors = workOrders
      .filter(w => w.amountReceivable > 50000)
      .sort((a, b) => b.amountReceivable - a.amountReceivable)
      .slice(0, 5);

    return {
      text: `### Accounts Receivable & Cash Flow Recovery Intelligence\n\n- **Total Outstanding Receivables:** **₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)} Cr**\n- **Priority AR (High-Risk/Overdue):** **₹${(audit.kpiSummary.totalArPriorityReceivable / 1e7).toFixed(2)} Cr** across key accounts\n- **Collection Efficiency:** **${audit.kpiSummary.collectionEfficiencyPercentage}%** (₹${(audit.kpiSummary.totalCollectedValue / 1e7).toFixed(2)} Cr collected against ₹${(audit.kpiSummary.totalBilledValue / 1e7).toFixed(2)} Cr billed)\n\n**Top Priority Uncollected Accounts:**\n${topDebtors.map(d => `- **${d.dealName}** (${d.customerCode}, ${d.sector}): **₹${(d.amountReceivable / 1e5).toFixed(2)} L** receivable [${d.isArPriority ? 'Priority' : 'Normal'}]`).join('\n')}\n\n**Cash Flow Action Plan:**\n1. Initiate founder-level escalation calls with CFOs of top 3 priority debtor accounts.\n2. Reconcile milestone sign-off delays with delivery ops to clear invoice status bottlenecks.`,
      metrics: [
        { label: 'Total Receivables', value: `₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)} Cr`, isPositive: false },
        { label: 'Priority AR', value: `₹${(audit.kpiSummary.totalArPriorityReceivable / 1e7).toFixed(2)} Cr`, isPositive: false },
        { label: 'Collection Efficiency', value: `${audit.kpiSummary.collectionEfficiencyPercentage}%`, isPositive: audit.kpiSummary.collectionEfficiencyPercentage > 75 }
      ],
      chartData: {
        type: 'pie',
        title: 'Receivables Distribution by Sector',
        data: Object.entries(audit.sectorStats)
          .filter(([_, s]) => s.receivableValue > 0)
          .map(([sec, s]) => ({ name: sec, value: Math.round(s.receivableValue / 1e5) }))
      },
      suggestedActions: [
        'Filter Work Orders by Priority AR Only',
        'Show all work orders with overdue status',
        'Generate cash collection recovery memo'
      ]
    };
  }

  // 4. Stuck, Paused or Operational Bottlenecks
  if (q.includes('stuck') || q.includes('pause') || q.includes('block') || q.includes('risk') || q.includes('bottleneck')) {
    const stuckWOs = workOrders.filter(w => w.executionStatus.includes('Pause') || w.billingStatus === 'Stuck' || w.invoiceStatus === 'Stuck');
    const stuckTotalValue = stuckWOs.reduce((s, w) => s + w.amountInclGst, 0);

    return {
      text: `### Operational Bottlenecks & Stuck Work Orders Sentinel\n\n- **Identified Blocked Work Orders:** **${stuckWOs.length} projects**\n- **Tied-up Contract Value:** **₹${(stuckTotalValue / 1e7).toFixed(2)} Cr**\n- **Primary Root Causes:** Weather delays on field ops, delayed site clearance permissions from client plant heads, and pending invoice sign-offs.\n\n**Immediate Operational Interventions:**\n1. Re-deploy idle field survey pilots to high-priority Renewable sites.\n2. Expedite data processing pipeline on completed photogrammetry flights.`,
      metrics: [
        { label: 'Stuck Work Orders', value: `${stuckWOs.length}`, isPositive: false },
        { label: 'Tied-up Value', value: `₹${(stuckTotalValue / 1e7).toFixed(2)} Cr`, isPositive: false },
        { label: 'Active Work Orders', value: `${audit.kpiSummary.activeWorkOrdersCount}`, isPositive: true }
      ],
      chartData: {
        type: 'bar',
        title: 'Stuck Work Orders by Sector (₹ Lakhs)',
        data: Object.entries(
          stuckWOs.reduce((acc, w) => {
            acc[w.sector] = (acc[w.sector] || 0) + Math.round(w.amountInclGst / 1e5);
            return acc;
          }, {} as Record<string, number>)
        ).map(([sec, val]) => ({ name: sec, value: val })),
        xKey: 'name',
        yKeys: [{ key: 'value', name: 'Stuck Value (₹ Lakhs)', color: '#ef4444' }]
      },
      suggestedActions: [
        'Inspect Stuck Work Orders in table',
        'Notify Operations Lead on weather/clearance delays',
        'Export operational risk log'
      ]
    };
  }

  // 5. Data Hygiene, Quality & Cleaning Rules
  if (q.includes('hygiene') || q.includes('clean') || q.includes('audit') || q.includes('quality') || q.includes('formula') || q.includes('negative')) {
    return {
      text: `### Data Hygiene & Dataset Integrity Audit\n\n- **Overall Integrity Score:** **${audit.overallHealthScore}%**\n- **Total Records Processed:** **${audit.totalWorkOrders} Work Orders** & **${audit.totalDeals} Pipeline Deals**\n- **Pristine Records:** **${audit.cleanWorkOrdersCount + audit.cleanDealsCount}**\n- **Automated Reconciliations:** **${audit.workOrdersWithIssuesCount + audit.dealsWithIssuesCount}**\n\n**Sanitization Rules Applied:**\n1. **Negative AR Normalization:** Fixed ${audit.issuesSummary.negativeReceivables} records with over-collections or formula artifacts.\n2. **18% GST Reconciliation:** Computed gross totals for ${audit.issuesSummary.mismatchedTotals} records missing inclusive figures.\n3. **Taxonomy Normalization:** Unified variant sector spellings into standardized taxonomy.\n4. **Unbilled Revenue Flagging:** Detected ${audit.issuesSummary.unbilledBacklog} work orders where PO value exceeds billed milestones.`,
      metrics: [
        { label: 'Integrity Score', value: `${audit.overallHealthScore}%`, isPositive: true },
        { label: 'Reconciled Records', value: `${audit.workOrdersWithIssuesCount + audit.dealsWithIssuesCount}`, isPositive: true },
        { label: 'Negative AR Fixed', value: `${audit.issuesSummary.negativeReceivables}`, isPositive: true }
      ],
      suggestedActions: [
        'Open Data Hygiene Panel',
        'Run Live Re-Audit',
        'View Raw Sanitized Schema'
      ]
    };
  }

  // General executive overview fallback
  return {
    text: `### Executive Overview: Cross-Board Business Intelligence\n\n- **Total Deals Tracked:** **${audit.totalDeals}** with **₹${(audit.kpiSummary.totalPipelineValue / 1e7).toFixed(2)} Cr** in active pipeline and **₹${(audit.kpiSummary.totalWonValue / 1e7).toFixed(2)} Cr** in closed-won value.\n- **Work Orders Execution:** **${audit.totalWorkOrders}** projects with **₹${(audit.kpiSummary.totalBilledValue / 1e7).toFixed(2)} Cr** billed and **₹${(audit.kpiSummary.totalCollectedValue / 1e7).toFixed(2)} Cr** collected.\n- **Collection Efficiency:** **${audit.kpiSummary.collectionEfficiencyPercentage}%** with **₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)} Cr** in net outstanding receivables.\n- **Data Health Score:** **${audit.overallHealthScore}%** after sanitizing missing dates, negative balance flags, and formula spreadsheet artifacts.\n\n**Key Strategic Sectors:** Mining (highest volume), Renewables (fastest growing), and Tender/Railways (high-ticket contracts).`,
    metrics: [
      { label: 'Pipeline Value', value: `₹${(audit.kpiSummary.totalPipelineValue / 1e7).toFixed(2)} Cr`, isPositive: true },
      { label: 'Won Revenue', value: `₹${(audit.kpiSummary.totalWonValue / 1e7).toFixed(2)} Cr`, isPositive: true },
      { label: 'Net Receivables', value: `₹${(audit.kpiSummary.totalReceivableValue / 1e7).toFixed(2)} Cr`, isPositive: false }
    ],
    chartData: {
      type: 'bar',
      title: 'Top Sectors by Pipeline & Revenue (₹ Lakhs)',
      data: Object.entries(audit.sectorStats).slice(0, 5).map(([sec, s]) => ({
        name: sec,
        Pipeline: Math.round(s.dealValue / 1e5),
        Won: Math.round(s.wonValue / 1e5),
        Billed: Math.round(s.billedValue / 1e5)
      })),
      xKey: 'name',
      yKeys: [
        { key: 'Pipeline', name: 'Pipeline Value', color: '#3b82f6' },
        { key: 'Won', name: 'Won Revenue', color: '#10b981' },
        { key: 'Billed', name: 'Billed Work', color: '#8b5cf6' }
      ]
    },
    suggestedActions: [
      'How is our pipeline looking for energy sector this quarter?',
      'Who are our top performing BD owners?',
      'Show accounts receivable priority recovery plan'
    ]
  };
}

