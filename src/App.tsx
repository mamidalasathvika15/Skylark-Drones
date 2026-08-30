import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { BiChatAgent } from './components/BiChatAgent';
import { LeadershipBriefingModal } from './components/LeadershipBriefingModal';
import { CLEAN_WORK_ORDERS, CLEAN_DEALS, DEFAULT_AUDIT, generateDataAudit } from './data/cleaner';
import { WorkOrder, Deal, DataQualityAudit } from './types';

export default function App() {
  const [workOrders] = useState<WorkOrder[]>(CLEAN_WORK_ORDERS);
  const [deals] = useState<Deal[]>(CLEAN_DEALS);
  const [audit, setAudit] = useState<DataQualityAudit>(DEFAULT_AUDIT);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isBriefingModalOpen, setIsBriefingModalOpen] = useState(false);

  // Re-audit action
  const handleRefreshData = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      const newAudit = generateDataAudit(workOrders, deals);
      setAudit(newAudit);
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-neutral-800 selection:text-white pb-12">
      
      {/* Navigation Header */}
      <Navbar
        audit={audit}
        onRefreshData={handleRefreshData}
        isRefreshing={isRefreshing}
        onOpenBriefingModal={() => setIsBriefingModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Skylark Drones Conversational Business Intelligence Agent */}
        <BiChatAgent
          audit={audit}
          workOrders={workOrders}
          deals={deals}
          onOpenBriefingModal={() => setIsBriefingModalOpen(true)}
        />
      </main>

      {/* Leadership Briefing Modal */}
      <LeadershipBriefingModal
        audit={audit}
        isOpen={isBriefingModalOpen}
        onClose={() => setIsBriefingModalOpen(false)}
      />
    </div>
  );
}

