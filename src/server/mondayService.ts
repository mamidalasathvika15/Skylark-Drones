import { WorkOrder, Deal } from '../types';
import { CLEAN_WORK_ORDERS, CLEAN_DEALS } from '../data/cleaner';

export interface MondayBoard {
  id: string;
  name: string;
  itemCount: number;
  columns: { id: string; title: string; type: string }[];
}

export async function testMondayConnection(apiKey: string): Promise<{ success: boolean; user?: any; boards?: MondayBoard[]; error?: string }> {
  if (!apiKey || apiKey.trim() === '') {
    return { success: false, error: 'API key is required.' };
  }

  // If user enters dummy or mock key, return simulated mock boards
  if (apiKey === 'MOCK_MONDAY_KEY' || apiKey.startsWith('mock_')) {
    return {
      success: true,
      user: {
        id: 'usr_skylark_exec',
        name: 'Skylark Operations Lead',
        email: 'operations@skylarkdrones.com'
      },
      boards: [
        {
          id: 'board_wo_tracker',
          name: 'Work Order Tracker (FY25-26)',
          itemCount: CLEAN_WORK_ORDERS.length,
          columns: [
            { id: 'deal_name', title: 'Deal Name Masked', type: 'text' },
            { id: 'customer_code', title: 'Customer Name Code', type: 'text' },
            { id: 'serial', title: 'Serial #', type: 'text' },
            { id: 'exec_status', title: 'Execution Status', type: 'status' },
            { id: 'sector', title: 'Sector', type: 'dropdown' },
            { id: 'amount_incl_gst', title: 'Amount in Rupees (Incl of GST)', type: 'numbers' },
            { id: 'billed_incl_gst', title: 'Billed Value (Incl of GST)', type: 'numbers' },
            { id: 'collected_amount', title: 'Collected Amount', type: 'numbers' },
            { id: 'receivable', title: 'Amount Receivable', type: 'numbers' }
          ]
        },
        {
          id: 'board_deals_funnel',
          name: 'Sales Pipeline & Deal Funnel',
          itemCount: CLEAN_DEALS.length,
          columns: [
            { id: 'deal_name', title: 'Deal Name', type: 'text' },
            { id: 'owner_code', title: 'Owner Code', type: 'people' },
            { id: 'client_code', title: 'Client Code', type: 'text' },
            { id: 'deal_status', title: 'Deal Status', type: 'status' },
            { id: 'stage', title: 'Deal Stage', type: 'status' },
            { id: 'probability', title: 'Closure Probability', type: 'status' },
            { id: 'value', title: 'Masked Deal Value', type: 'numbers' },
            { id: 'sector', title: 'Sector/service', type: 'dropdown' }
          ]
        }
      ]
    };
  }

  // Real Monday.com GraphQL API call
  try {
    const query = `
      query {
        me {
          id
          name
          email
        }
        boards (limit: 10) {
          id
          name
          columns {
            id
            title
            type
          }
        }
      }
    `;

    const response = await fetch('https://api.monday.com/v2', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': apiKey,
        'API-Version': '2023-10'
      },
      body: JSON.stringify({ query })
    });

    const data = await response.json();
    if (data.errors && data.errors.length > 0) {
      return { success: false, error: data.errors[0].message };
    }

    const me = data.data?.me;
    const boards = (data.data?.boards || []).map((b: any) => ({
      id: b.id,
      name: b.name,
      itemCount: 0,
      columns: b.columns || []
    }));

    return {
      success: true,
      user: me,
      boards
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to connect to Monday.com API' };
  }
}

export async function executeMondayGraphQLQuery(apiKey: string, query: string, variables: any = {}): Promise<any> {
  if (!apiKey || apiKey === 'MOCK_MONDAY_KEY' || apiKey.startsWith('mock_')) {
    // Return mock data schema
    return {
      data: {
        boards: [
          {
            id: 'board_wo_tracker',
            name: 'Work Order Tracker (Mock)',
            items_page: {
              items: CLEAN_WORK_ORDERS.slice(0, 10).map(w => ({
                id: w.id,
                name: w.dealName,
                column_values: [
                  { id: 'serial', text: w.serialNumber, value: w.serialNumber },
                  { id: 'customer', text: w.customerCode, value: w.customerCode },
                  { id: 'status', text: w.executionStatus, value: w.executionStatus },
                  { id: 'amount', text: String(w.amountInclGst), value: String(w.amountInclGst) },
                  { id: 'billed', text: String(w.billedInclGst), value: String(w.billedInclGst) },
                  { id: 'collected', text: String(w.collectedInclGst), value: String(w.collectedInclGst) }
                ]
              }))
            }
          }
        ]
      }
    };
  }

  const response = await fetch('https://api.monday.com/v2', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': apiKey,
      'API-Version': '2023-10'
    },
    body: JSON.stringify({ query, variables })
  });

  return await response.json();
}
