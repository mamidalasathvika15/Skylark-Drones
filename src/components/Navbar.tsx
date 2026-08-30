import React from 'react';
import { 
  ShieldCheck, 
  FileText, 
  RefreshCw,
  Layers
} from 'lucide-react';
import { DataQualityAudit } from '../types';

interface NavbarProps {
  audit: DataQualityAudit;
  onRefreshData: () => void;
  isRefreshing: boolean;
  onOpenBriefingModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  audit,
  onRefreshData,
  isRefreshing,
  onOpenBriefingModal,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-black/95 backdrop-blur-md border-b border-neutral-800">
      {/* Top Banner / Brand row */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Identity */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-700 flex items-center justify-center">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-base font-bold tracking-tight text-white">
                  Skylark Drones
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Business Intelligence & Operations
              </p>
            </div>
          </div>

          {/* Right Action buttons */}
          <div className="flex items-center space-x-3">
            {/* Quick Data Health Chip */}
            <div 
              className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800"
              title="Data Cleaning and Integrity Status"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <div className="text-xs text-neutral-400">
                <span>Data Health: </span>
                <span className="font-semibold text-emerald-400">{audit.overallHealthScore}%</span>
              </div>
            </div>

            {/* Generate Leadership Briefing Button */}
            <button
              onClick={onOpenBriefingModal}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-neutral-200 text-black transition-all cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Leadership Briefing</span>
            </button>

            {/* Refresh / Re-audit button */}
            <button
              onClick={onRefreshData}
              disabled={isRefreshing}
              className="p-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors disabled:opacity-50 cursor-pointer"
              title="Refresh and re-audit datasets"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-white' : ''}`} />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};

