export interface WorkOrder {
  id: string;
  serialNumber: string;
  dealName: string;
  customerCode: string;
  natureOfWork: 'One time Project' | 'Monthly Contract' | 'Annual Rate Contract' | 'Proof of Concept' | string;
  lastExecutedMonth?: string;
  executionStatus: 'Completed' | 'Ongoing' | 'Not Started' | 'Executed until current month' | 'Pause / struck' | 'Partial Completed' | 'Details pending from Client' | string;
  dataDeliveryDate?: string;
  dateOfPO?: string;
  documentType?: 'Purchase Order' | 'LOA/LOI' | 'Email Confirmation' | string;
  probableStartDate?: string;
  probableEndDate?: string;
  ownerCode: string;
  sector: 'Mining' | 'Renewables' | 'Powerline' | 'Railways' | 'Construction' | 'Others' | 'Tender' | 'DSP' | string;
  typeOfWork: string;
  skylarkSoftware: 'NONE' | 'SPECTRA' | 'DMO' | 'SPECTRA + DMO' | string;
  lastInvoiceDate?: string;
  latestInvoiceNo?: string;
  amountExclGst: number;
  amountInclGst: number;
  billedExclGst: number;
  billedInclGst: number;
  collectedInclGst: number;
  amountReceivable: number;
  isArPriority: boolean;
  quantityByOps?: number | string;
  quantityAsPerPo?: string;
  quantityBilled?: number | string;
  balanceQuantity?: number | string;
  invoiceStatus: 'Fully Billed' | 'Partially Billed' | 'Not billed yet' | 'Stuck' | 'Billed- Visit 7' | 'Billed- Visit 3' | string;
  expectedBillingMonth?: string;
  actualBillingMonth?: string;
  actualCollectionMonth?: string;
  woStatusBilled: 'Open' | 'Closed' | string;
  collectionStatus?: string;
  billingStatus: 'Billed' | 'Partially Billed' | 'Update Required' | 'Not Billable' | 'Stuck' | string;
  dataQualityIssues?: string[];
}

export interface Deal {
  id: string;
  dealName: string;
  ownerCode: string;
  clientCode: string;
  dealStatus: 'Open' | 'On Hold' | 'Dead' | 'Won' | string;
  closeDate?: string;
  closureProbability: 'High' | 'Medium' | 'Low' | string;
  maskedDealValue: number;
  tentativeCloseDate?: string;
  dealStage: string;
  productDeal: 'Pure Service' | 'Service + Spectra' | 'Spectra Deal' | 'Spectra + DMO' | 'Hardware' | 'Dock + DMO + Spectra + Service' | 'Dock + Spectra + Service' | 'Dock + DMO' | string;
  sector: 'Mining' | 'Renewables' | 'Powerline' | 'Railways' | 'Construction' | 'Tender' | 'DSP' | 'Others' | 'Aviation' | 'Manufacturing' | 'Security and Surveillance' | string;
  createdDate?: string;
  dataQualityIssues?: string[];
}

export interface DataQualityAudit {
  totalWorkOrders: number;
  totalDeals: number;
  cleanWorkOrdersCount: number;
  workOrdersWithIssuesCount: number;
  cleanDealsCount: number;
  dealsWithIssuesCount: number;
  overallHealthScore: number; // 0-100
  issuesSummary: {
    missingDates: number;
    negativeReceivables: number;
    unbilledBacklog: number;
    stuckOrPaused: number;
    unassignedOwners: number;
    mismatchedTotals: number;
  };
  sectorStats: {
    [sector: string]: {
      dealsCount: number;
      dealValue: number;
      wonValue: number;
      workOrdersCount: number;
      billedValue: number;
      collectedValue: number;
      receivableValue: number;
    };
  };
  ownerStats: {
    [owner: string]: {
      dealsCount: number;
      totalDealValue: number;
      wonDealValue: number;
      workOrdersCount: number;
      billedValue: number;
      collectedValue: number;
      winRate: number;
    };
  };
  kpiSummary: {
    totalPipelineValue: number;
    weightedPipelineValue: number;
    totalWonValue: number;
    totalBilledValue: number;
    totalCollectedValue: number;
    totalReceivableValue: number;
    totalArPriorityReceivable: number;
    winRatePercentage: number;
    collectionEfficiencyPercentage: number;
    activeWorkOrdersCount: number;
    stuckWorkOrdersCount: number;
  };
}

export interface MondayConnectionConfig {
  apiKey: string;
  workOrdersBoardId: string;
  dealsBoardId: string;
  isConnected: boolean;
  lastSyncedAt?: string;
  statusMessage?: string;
}

export interface AgentChatMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  text: string;
  timestamp: string;
  suggestedActions?: string[];
  chartData?: {
    type: 'bar' | 'line' | 'pie' | 'radar';
    title: string;
    data: any[];
    xKey?: string;
    yKeys?: { key: string; name: string; color: string }[];
  };
  metrics?: { label: string; value: string; trend?: string; isPositive?: boolean }[];
  tableData?: {
    columns: { key: string; header: string }[];
    rows: any[];
  };
  dataQualityNotes?: string[];
}

export interface LeadershipBriefing {
  id: string;
  title: string;
  period: string;
  generatedAt: string;
  executiveSummary: string;
  keyHighlights: string[];
  sectoralPerformance: {
    sector: string;
    pipeline: number;
    revenueWon: number;
    billed: number;
    collected: number;
    commentary: string;
  }[];
  arRecoveryPlan: {
    priorityAccountsTotal: number;
    topDebtors: { customer: string; amount: number; invoiceStatus: string; action: string }[];
    recommendedSteps: string[];
  };
  operationalBottlenecks: {
    stuckCount: number;
    stuckValue: number;
    details: string[];
  };
  founderRecommendations: string[];
}
