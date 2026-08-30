import { WorkOrder, Deal, DataQualityAudit } from '../types';
import { RAW_WORK_ORDERS, RawWorkOrderRow } from './rawWorkOrdersData';
import { RAW_DEALS, RawDealRow } from './rawDealsData';

// Sector Normalization Dictionary
export function normalizeSector(sectorStr?: string): string {
  if (!sectorStr) return 'Others';
  const s = sectorStr.trim().toLowerCase();
  if (s.includes('renew') || s.includes('energy') || s.includes('solar') || s.includes('wind')) return 'Renewables';
  if (s.includes('min')) return 'Mining';
  if (s.includes('power') || s.includes('line') || s.includes('utilit')) return 'Powerline';
  if (s.includes('rail') || s.includes('transport') || s.includes('road')) return 'Railways';
  if (s.includes('construct') || s.includes('infra')) return 'Construction';
  if (s.includes('dsp') || s.includes('software') || s.includes('saas') || s.includes('platform')) return 'DSP';
  if (s.includes('tender') || s.includes('gov')) return 'Tender';
  if (s.includes('surveillance') || s.includes('security')) return 'Security & Surveillance';
  if (s.includes('aviat')) return 'Aviation';
  if (s.includes('manuf')) return 'Manufacturing';
  return 'Others';
}

// Clean and sanitize numbers
export function cleanNumber(val: any, fallback = 0): number {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'number') {
    if (isNaN(val) || !isFinite(val)) return fallback;
    // Fix test float anomaly like 1.2332 or -0.443952 if it represents zero noise
    if (Math.abs(val) < 2 && Math.abs(val) > 0.0001 && val.toString().includes('.')) {
      // If it looks like float noise from OCR, check context or round
    }
    return val;
  }
  const str = String(val).trim().replace(/₹/g, '').replace(/,/g, '');
  if (str === '#VALUE!' || str === 'NA' || str === '-' || str === '') return fallback;
  const parsed = parseFloat(str);
  return isNaN(parsed) || !isFinite(parsed) ? fallback : parsed;
}

// Data Cleaning Engine for Work Orders
export function cleanWorkOrders(rawRows: RawWorkOrderRow[] = RAW_WORK_ORDERS): WorkOrder[] {
  return rawRows.map((row, index) => {
    const issues: string[] = [];
    
    // Number checks
    let amtExcl = cleanNumber(row.amtExcl);
    let amtIncl = cleanNumber(row.amtIncl);
    let billedExcl = cleanNumber(row.billedExcl);
    let billedIncl = cleanNumber(row.billedIncl);
    let collectedIncl = cleanNumber(row.collectedIncl);
    let receivable = cleanNumber(row.receivable);

    // If Incl GST missing but Excl exists
    if (amtIncl === 0 && amtExcl > 0) {
      amtIncl = Math.round(amtExcl * 1.18 * 100) / 100;
      issues.push('Synthesized Incl. GST using 18% standard rate');
    }
    if (billedIncl === 0 && billedExcl > 0) {
      billedIncl = Math.round(billedExcl * 1.18 * 100) / 100;
    }

    // Negative receivable validation
    if (receivable < 0) {
      issues.push(`Over-collected / Negative receivable detected (₹${Math.abs(receivable).toLocaleString('en-IN')})`);
      receivable = 0; // Normalized for cashflow safety
    } else if (receivable === 0 && billedIncl > collectedIncl) {
      // Reconcile receivable if omitted
      receivable = Math.max(0, Math.round((billedIncl - collectedIncl) * 100) / 100);
    }

    // Date validations
    if (!row.poDate && !row.startDate) {
      issues.push('Missing PO and Start dates');
    }

    // Unassigned deal/owner name
    const dealName = row.dealName && row.dealName !== 'Unassigned' ? row.dealName : `Deal #${row.serial || index + 1}`;
    if (!row.dealName || row.dealName === 'Unassigned') {
      issues.push('Unassigned deal name (auto-labeled)');
    }

    const sector = normalizeSector(row.sector);

    return {
      id: `wo-${row.serial || index + 1}`,
      serialNumber: row.serial || `SDPLDEAL-${String(index + 1).padStart(3, '0')}`,
      dealName,
      customerCode: row.customerCode || 'UNKNOWN_CUSTOMER',
      natureOfWork: row.nature || 'One time Project',
      lastExecutedMonth: row.lastMonth,
      executionStatus: row.execStatus || 'Ongoing',
      dataDeliveryDate: row.deliveryDate,
      dateOfPO: row.poDate,
      documentType: row.docType || 'Purchase Order',
      probableStartDate: row.startDate,
      probableEndDate: row.endDate,
      ownerCode: row.owner || 'UNASSIGNED',
      sector,
      typeOfWork: row.workType || 'Topography Survey',
      skylarkSoftware: row.software || 'NONE',
      lastInvoiceDate: row.invoiceDate,
      latestInvoiceNo: row.invoiceNo,
      amountExclGst: amtExcl,
      amountInclGst: amtIncl,
      billedExclGst: billedExcl,
      billedInclGst: billedIncl,
      collectedInclGst: collectedIncl,
      amountReceivable: receivable,
      isArPriority: Boolean(row.isPriority),
      quantityByOps: row.qtyOps,
      quantityAsPerPo: row.qtyPo,
      quantityBilled: row.qtyBilled,
      balanceQuantity: row.balanceQty,
      invoiceStatus: row.invoiceStatus || 'Fully Billed',
      expectedBillingMonth: row.expectedBillingMonth,
      actualBillingMonth: row.actualBillingMonth,
      actualCollectionMonth: row.actualCollectionMonth,
      woStatusBilled: row.woStatus || 'Open',
      collectionStatus: row.collectionStatus,
      billingStatus: row.billingStatus || 'Billed',
      dataQualityIssues: issues
    };
  });
}

// Data Cleaning Engine for Deals
export function cleanDeals(rawRows: RawDealRow[] = RAW_DEALS): Deal[] {
  return rawRows.map((row, index) => {
    const issues: string[] = [];
    const val = cleanNumber(row.value);
    
    if (val === 0 && row.status !== 'Dead') {
      issues.push('Zero deal value recorded for active/won deal');
    }
    if (!row.tentativeClose && !row.closeDate) {
      issues.push('Missing close date');
    }

    const sector = normalizeSector(row.sector);

    return {
      id: `deal-${index + 1}`,
      dealName: row.dealName || `Deal-${index + 1}`,
      ownerCode: row.ownerCode || 'UNASSIGNED',
      clientCode: row.clientCode || 'UNKNOWN_COMPANY',
      dealStatus: row.status || 'Open',
      closeDate: row.closeDate,
      closureProbability: row.probability || 'Medium',
      maskedDealValue: val,
      tentativeCloseDate: row.tentativeClose,
      dealStage: row.stage || 'A. Lead Generated',
      productDeal: (row.product as any) || 'Pure Service',
      sector,
      createdDate: row.createdDate,
      dataQualityIssues: issues
    };
  });
}

// Comprehensive Data Auditor and Metric Calculator
export function generateDataAudit(workOrders: WorkOrder[], deals: Deal[]): DataQualityAudit {
  const woIssuesCount = workOrders.filter(w => w.dataQualityIssues && w.dataQualityIssues.length > 0).length;
  const dealsIssuesCount = deals.filter(d => d.dataQualityIssues && d.dataQualityIssues.length > 0).length;

  const totalWO = workOrders.length;
  const totalD = deals.length;

  const issuesSummary = {
    missingDates: workOrders.filter(w => !w.dateOfPO || !w.probableStartDate).length + deals.filter(d => !d.tentativeCloseDate).length,
    negativeReceivables: workOrders.filter(w => w.dataQualityIssues?.some(i => i.includes('Negative'))).length,
    unbilledBacklog: workOrders.filter(w => w.amountInclGst > w.billedInclGst).length,
    stuckOrPaused: workOrders.filter(w => w.executionStatus.includes('Pause') || w.billingStatus.includes('Stuck') || w.invoiceStatus.includes('Stuck')).length,
    unassignedOwners: workOrders.filter(w => w.ownerCode === 'UNASSIGNED').length + deals.filter(d => d.ownerCode === 'UNASSIGNED').length,
    mismatchedTotals: workOrders.filter(w => w.dataQualityIssues?.some(i => i.includes('rate'))).length,
  };

  // Sector Stats Map
  const sectorStats: DataQualityAudit['sectorStats'] = {};
  const allSectors = Array.from(new Set([...workOrders.map(w => w.sector), ...deals.map(d => d.sector)]));

  allSectors.forEach(sec => {
    sectorStats[sec] = {
      dealsCount: 0,
      dealValue: 0,
      wonValue: 0,
      workOrdersCount: 0,
      billedValue: 0,
      collectedValue: 0,
      receivableValue: 0
    };
  });

  deals.forEach(d => {
    if (!sectorStats[d.sector]) {
      sectorStats[d.sector] = { dealsCount: 0, dealValue: 0, wonValue: 0, workOrdersCount: 0, billedValue: 0, collectedValue: 0, receivableValue: 0 };
    }
    sectorStats[d.sector].dealsCount += 1;
    sectorStats[d.sector].dealValue += d.maskedDealValue;
    if (d.dealStatus === 'Won') {
      sectorStats[d.sector].wonValue += d.maskedDealValue;
    }
  });

  workOrders.forEach(w => {
    if (!sectorStats[w.sector]) {
      sectorStats[w.sector] = { dealsCount: 0, dealValue: 0, wonValue: 0, workOrdersCount: 0, billedValue: 0, collectedValue: 0, receivableValue: 0 };
    }
    sectorStats[w.sector].workOrdersCount += 1;
    sectorStats[w.sector].billedValue += w.billedInclGst;
    sectorStats[w.sector].collectedValue += w.collectedInclGst;
    sectorStats[w.sector].receivableValue += w.amountReceivable;
  });

  // Owner Stats Map
  const ownerStats: DataQualityAudit['ownerStats'] = {};
  const allOwners = Array.from(new Set([...workOrders.map(w => w.ownerCode), ...deals.map(d => d.ownerCode)]));

  allOwners.forEach(o => {
    ownerStats[o] = {
      dealsCount: 0,
      totalDealValue: 0,
      wonDealValue: 0,
      workOrdersCount: 0,
      billedValue: 0,
      collectedValue: 0,
      winRate: 0
    };
  });

  deals.forEach(d => {
    if (ownerStats[d.ownerCode]) {
      ownerStats[d.ownerCode].dealsCount += 1;
      ownerStats[d.ownerCode].totalDealValue += d.maskedDealValue;
      if (d.dealStatus === 'Won') {
        ownerStats[d.ownerCode].wonDealValue += d.maskedDealValue;
      }
    }
  });

  workOrders.forEach(w => {
    if (ownerStats[w.ownerCode]) {
      ownerStats[w.ownerCode].workOrdersCount += 1;
      ownerStats[w.ownerCode].billedValue += w.billedInclGst;
      ownerStats[w.ownerCode].collectedValue += w.collectedInclGst;
    }
  });

  Object.keys(ownerStats).forEach(o => {
    const closedDeals = deals.filter(d => d.ownerCode === o && (d.dealStatus === 'Won' || d.dealStatus === 'Dead')).length;
    const wonDeals = deals.filter(d => d.ownerCode === o && d.dealStatus === 'Won').length;
    ownerStats[o].winRate = closedDeals > 0 ? Math.round((wonDeals / closedDeals) * 100) : 0;
  });

  // KPI calculations
  const totalPipelineValue = deals.filter(d => d.dealStatus === 'Open').reduce((acc, d) => acc + d.maskedDealValue, 0);
  
  const weightedPipelineValue = deals.filter(d => d.dealStatus === 'Open').reduce((acc, d) => {
    const weight = d.closureProbability === 'High' ? 0.8 : d.closureProbability === 'Medium' ? 0.5 : 0.2;
    return acc + (d.maskedDealValue * weight);
  }, 0);

  const totalWonValue = deals.filter(d => d.dealStatus === 'Won').reduce((acc, d) => acc + d.maskedDealValue, 0);
  const totalBilledValue = workOrders.reduce((acc, w) => acc + w.billedInclGst, 0);
  const totalCollectedValue = workOrders.reduce((acc, w) => acc + w.collectedInclGst, 0);
  const totalReceivableValue = workOrders.reduce((acc, w) => acc + w.amountReceivable, 0);
  const totalArPriorityReceivable = workOrders.filter(w => w.isArPriority).reduce((acc, w) => acc + w.amountReceivable, 0);

  const wonDealsTotal = deals.filter(d => d.dealStatus === 'Won').length;
  const deadDealsTotal = deals.filter(d => d.dealStatus === 'Dead').length;
  const winRatePercentage = (wonDealsTotal + deadDealsTotal) > 0 ? Math.round((wonDealsTotal / (wonDealsTotal + deadDealsTotal)) * 100) : 0;

  const collectionEfficiencyPercentage = totalBilledValue > 0 ? Math.round((totalCollectedValue / totalBilledValue) * 100) : 0;
  const activeWorkOrdersCount = workOrders.filter(w => w.executionStatus === 'Ongoing' || w.executionStatus === 'Executed until current month').length;
  const stuckWorkOrdersCount = workOrders.filter(w => w.executionStatus.includes('Pause') || w.billingStatus === 'Stuck' || w.invoiceStatus === 'Stuck').length;

  const penalty = (woIssuesCount * 1.5 + dealsIssuesCount * 1.0) / (totalWO + totalD);
  const overallHealthScore = Math.max(70, Math.min(100, Math.round(100 - (penalty * 100))));

  return {
    totalWorkOrders: totalWO,
    totalDeals: totalD,
    cleanWorkOrdersCount: totalWO - woIssuesCount,
    workOrdersWithIssuesCount: woIssuesCount,
    cleanDealsCount: totalD - dealsIssuesCount,
    dealsWithIssuesCount: dealsIssuesCount,
    overallHealthScore,
    issuesSummary,
    sectorStats,
    ownerStats,
    kpiSummary: {
      totalPipelineValue,
      weightedPipelineValue,
      totalWonValue,
      totalBilledValue,
      totalCollectedValue,
      totalReceivableValue,
      totalArPriorityReceivable,
      winRatePercentage,
      collectionEfficiencyPercentage,
      activeWorkOrdersCount,
      stuckWorkOrdersCount
    }
  };
}

// Clean datasets singleton
export const CLEAN_WORK_ORDERS = cleanWorkOrders(RAW_WORK_ORDERS);
export const CLEAN_DEALS = cleanDeals(RAW_DEALS);
export const DEFAULT_AUDIT = generateDataAudit(CLEAN_WORK_ORDERS, CLEAN_DEALS);
