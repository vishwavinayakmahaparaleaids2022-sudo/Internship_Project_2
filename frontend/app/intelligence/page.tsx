import PageHeader from '@/components/ui/PageHeader';
import { Cpu, Sparkles, Binary, ArrowRight, ShieldCheck, Activity } from 'lucide-react';
import Link from 'next/link';

export default function IntelligencePage() {
  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <PageHeader
        title="Predictive Intelligence & Machine Learning"
        description="Unified model governance, automated demand classification, delivery latency inference, and customer lifetime value prediction."
        status="connected"
        statusLabel="Research & Evaluation"
      />

      {/* Editorial Roadmap Dossier */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-8 shadow-[0_1px_3px_rgba(51,56,49,0.04)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EDE8DF]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#526044] bg-[#E8EDE4] px-3 py-1 rounded-full border border-[#CAD8C5]">
                ML Governance Framework
              </span>
              <span className="text-xs text-[#787D74]">Scikit-Learn Models</span>
            </div>
            <h3 className="text-xl font-bold text-[#333831] mt-1">
              Decathlon Atelier Intelligence Architecture
            </h3>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F7F6F0] hover:bg-[#EAE6DC] text-xs font-semibold text-[#526044] border border-[#E2DDD2] transition-colors self-start sm:self-auto"
          >
            <span>Inspect Product ML Model</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <p className="text-sm text-[#787D74] leading-relaxed max-w-3xl">
          The intelligence layer houses our machine learning pipelines. All experimental models operate under strict governance protocols, ensuring statistical rigor and preventing black-box decisions when deterministic operational rules provide superior reliability.
        </p>

        {/* Model Architecture Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#526044]">
              <Cpu className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#333831]">Demand Classifier</h4>
              <span className="text-[10px] font-semibold text-[#B58A63] bg-[#FAF6EE] px-2 py-0.5 rounded border border-[#E8DEC8]">
                24.4% CV
              </span>
            </div>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Random Forest model classifying SKUs into 4 velocity tiers based on catalog features. Governed as experimental due to extreme transaction sparsity.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#7E8F6A]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#333831]">Delay Predictor</h4>
              <span className="text-[10px] font-semibold text-[#526044] bg-[#E8EDE4] px-2 py-0.5 rounded border border-[#CAD8C5]">
                Deployed
              </span>
            </div>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Binary classification assessing carrier dispatch delay probability based on order attributes and shipment mode.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6F0] border border-[#EAE6DC] space-y-2">
            <div className="p-2 rounded-lg bg-white border border-[#E2DDD2] w-fit text-[#526044]">
              <Binary className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#333831]">CLV Stratification</h4>
              <span className="text-[10px] font-semibold text-[#526044] bg-[#E8EDE4] px-2 py-0.5 rounded border border-[#CAD8C5]">
                Deterministic
              </span>
            </div>
            <p className="text-xs text-[#787D74] leading-relaxed">
              Empirical Pareto percentile stratification classifying accounts into VIP (Top 20%), Mid-Tier (Next 50%), and Core (Lower 30%).
            </p>
          </div>
        </div>

        {/* Current Ground Truth Summary */}
        <div className="pt-4 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#787D74]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#526044]" />
            <span>Academic Rigor: Complete disclosure of baseline models and cross-validation boundaries</span>
          </div>
          <span className="font-semibold text-[#526044]">FastAPI Endpoints Active</span>
        </div>
      </div>
    </div>
  );
}
