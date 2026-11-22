import PageHeader from '@/components/ui/PageHeader';
import { RotateCcw, Package, AlertTriangle, ArrowRight, ShieldCheck, IndianRupee } from 'lucide-react';
import Link from 'next/link';

export default function ReturnsPage() {
  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <PageHeader
        title="Returns & Reverse Logistics"
        description="Customer order return root-cause analysis, category return rates, SKU quality feedback, and revenue restitution."
        status="connected"
        statusLabel="Roadmap Phase 5.2"
      />

      {/* Editorial Roadmap Dossier */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-8 shadow-[0_1px_3px_rgba(51,56,49,0.04)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EDE8DF]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C88E72] bg-[#FBF1EC] px-3 py-1 rounded-full border border-[#E8C2B3]">
                Planned Capability
              </span>
              <span className="text-xs text-[#787D74]">Phase 5 Extension</span>
            </div>
            <h3 className="text-xl font-bold text-[#333831] mt-1">
              Reverse Logistics & SKU Quality Feedback Engine
            </h3>
          </div>
          <Link
            href="/inventory"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F7F6F0] hover:bg-[#EAE6DC] text-xs font-semibold text-[#526044] border border-[#E2DDD2] transition-colors self-start sm:self-auto"
          >
            <span>View Inventory Health</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <p className="text-sm text-[#787D74] leading-relaxed max-w-3xl">
          The returns analytics module provides deep inspection into product quality reasons, defect clustering across apparel vs. hardware sport categories, and automated restock inspection workflows.
        </p>

        {/* Planned Capability Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#C88E72]">
              <RotateCcw className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-[#333831]">Return Reason Taxonomy</h4>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Categorical breakdown of sizing mismatches, physical defects, late delivery cancellations, and customer remorse.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#526044]">
              <Package className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-[#333831]">SKU Quarantine & Restock</h4>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Automated quality control gating determining whether returned units re-enter active stock or route to refurbishment.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#B58A63]">
              <IndianRupee className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-[#333831]">Financial Impact Modeling</h4>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Net realized gross margin calculation accounting for reverse logistics freight and restocking overhead.
            </p>
          </div>
        </div>

        {/* Current Ground Truth Summary */}
        <div className="pt-4 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#787D74]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#526044]" />
            <span>Observed Dataset Baseline: 38 Returns (5.07% rate) • ₹7.31L Returned Gross Value</span>
          </div>
          <span className="font-semibold text-[#526044]">Summary in Executive Overview</span>
        </div>
      </div>
    </div>
  );
}
