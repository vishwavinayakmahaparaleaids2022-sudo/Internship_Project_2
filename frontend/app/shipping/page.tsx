import PageHeader from '@/components/ui/PageHeader';
import { Truck, Clock, CheckCircle, MapPin, ArrowRight, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export default function ShippingPage() {
  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <PageHeader
        title="Logistics & Delivery Operations"
        description="Omnichannel carrier fulfillment, transit route efficiency, delay prediction models, and freight cost analytics."
        status="connected"
        statusLabel="Roadmap Phase 5.1"
      />

      {/* Editorial Roadmap Dossier */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-8 shadow-[0_1px_3px_rgba(51,56,49,0.04)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EDE8DF]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#526044] bg-[#E8EDE4] px-3 py-1 rounded-full border border-[#CAD8C5]">
                Planned Capability
              </span>
              <span className="text-xs text-[#787D74]">Phase 5 Extension</span>
            </div>
            <h3 className="text-xl font-bold text-[#333831] mt-1">
              Multi-Modal Freight & Delivery Transit Matrix
            </h3>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F7F6F0] hover:bg-[#EAE6DC] text-xs font-semibold text-[#526044] border border-[#E2DDD2] transition-colors self-start sm:self-auto"
          >
            <span>View Active Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <p className="text-sm text-[#787D74] leading-relaxed max-w-3xl">
          The Decathlon shipping module focuses on carrier-level dispatch analysis, regional hub distribution, and predictive machine-learning transit latency classification. Ground truth data currently indicates an 89.8% on-time delivery rate across 750 historical dispatches.
        </p>

        {/* Planned Capability Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#526044]">
              <Truck className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-[#333831]">Carrier SLAs & Routing</h4>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Real-time delivery performance monitoring across Standard, Express, and Same-Day fulfillment channels.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#7E8F6A]">
              <Clock className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-[#333831]">Transit Latency Prediction</h4>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Gradient-boosted machine learning model predicting delivery delays based on weather, route distance, and regional density.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#526044]">
              <MapPin className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-[#333831]">Hub-Level Geofencing</h4>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Spatial allocation of physical inventory across metropolitan fulfillment centers to minimize average shipping days.
            </p>
          </div>
        </div>

        {/* Current Ground Truth Summary */}
        <div className="pt-4 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#787D74]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#526044]" />
            <span>SQLite Data Validated: 750 Shipments • 674 On-Time Deliveries (89.87%)</span>
          </div>
          <span className="font-semibold text-[#526044]">Active in Overview Section</span>
        </div>
      </div>
    </div>
  );
}
