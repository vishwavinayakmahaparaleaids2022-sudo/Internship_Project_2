'use client';

import { useState } from 'react';
import { Cpu, AlertTriangle, Play, RefreshCw, BarChart2 } from 'lucide-react';
import type { DemandTierPredictionRequest, DemandTierPredictionResponse } from '@/types/api';
import { predictDemandTier } from '@/lib/api/intelligence';
import { formatPercent } from '@/lib/utils/formatting';

const DEFAULT_DEMAND_PAYLOAD: DemandTierPredictionRequest = {
  sport_category: 'Running',
  brand: 'Kalenji',
  price: 1999.0,
  discount_pct: 15.0,
  rating: 4.2,
};

const CATEGORIES = ['Running', 'Swimming', 'Football', 'Cricket', 'Badminton', 'Yoga', 'Hiking', 'Cycling', 'Camping', 'Fitness'];
const BRANDS = ['Kalenji', 'Nabaiji', 'Kipsta', 'Quechua', 'Domyos', 'Btwin', 'Artengo', 'Inesis'];

export default function DemandTierPredictorForm() {
  const [formData, setFormData] = useState<DemandTierPredictionRequest>(DEFAULT_DEMAND_PAYLOAD);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DemandTierPredictionResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await predictDemandTier(formData);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 space-y-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <div className="border-b border-[#EDE8DF] pb-4">
        <div className="flex items-center gap-2 mb-1">
          <div className="p-1.5 rounded-lg bg-[#F7F6F0] border border-[#EDE8DF] text-[#7E8F6A]">
            <Cpu className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C88E72] bg-[#FAF5F2] px-2.5 py-0.5 rounded-full border border-[#E8DEC8]">
            Demonstration ML Model
          </span>
        </div>
        <h3 className="text-base font-bold text-[#333831] mt-1">
          SKU Demand Velocity Tier Classifier
        </h3>
        <p className="text-xs text-[#787D74] mt-0.5">
          Random Forest classifier estimating 4-tier demand category (Zero, Low, Moderate, High) from intrinsic product attributes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 text-xs">
          <div>
            <label className="block font-medium text-[#333831] mb-1">Sport Category</label>
            <select
              value={formData.sport_category}
              onChange={(e) => setFormData({ ...formData, sport_category: e.target.value })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Brand</label>
            <select
              value={formData.brand}
              onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            >
              {BRANDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Catalog Price (₹)</label>
            <input
              type="number"
              min="1"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Discount Percentage (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={formData.discount_pct}
              onChange={(e) => setFormData({ ...formData, discount_pct: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Product Rating (0.0 – 5.0)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="5"
              value={formData.rating}
              onChange={(e) => setFormData({ ...formData, rating: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#526044] hover:bg-[#3D4733] text-white text-xs font-semibold transition-colors disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Running Feature Inference…</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>Predict SKU Demand Tier</span>
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FAF5F2] border border-[#E8DEC8] text-xs text-[#C88E72]">
          {error}
        </div>
      )}

      {result && (
        <div className="p-4.5 rounded-xl bg-[#FAF9F5] border border-[#EDE8DF] space-y-4 animate-fade-in-up">
          {/* Mandatory Governance Warning */}
          <div className="p-2.5 rounded-lg bg-[#FAF5F2] border border-[#E8DEC8] flex items-center gap-2 text-xs text-[#C88E72]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{result.warning}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-white border border-[#EDE8DF] space-y-1">
              <span className="text-[11px] text-[#787D74]">Predicted Demand Tier</span>
              <p className="text-base font-bold text-[#526044]">{result.predicted_tier} Velocity</p>
              <span className="text-[10px] text-[#9A9E95]">Tier ID: {result.predicted_tier_id}</span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-[#EDE8DF] space-y-1">
              <span className="text-[11px] text-[#787D74]">Confidence Score</span>
              <p className="text-base font-bold text-[#333831]">{formatPercent(result.confidence * 100, 1)}</p>
              <span className="text-[10px] text-[#9A9E95]">Selected Class Probability</span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-[#EDE8DF] space-y-1">
              <span className="text-[11px] text-[#787D74]">Model Architecture</span>
              <p className="text-xs font-semibold text-[#333831] truncate">{result.model_name}</p>
              <span className="text-[10px] text-[#9A9E95]">Random Forest (Scikit-Learn)</span>
            </div>
          </div>

          {/* Probability Distribution */}
          <div className="p-3.5 rounded-lg bg-white border border-[#EDE8DF] space-y-2.5">
            <h5 className="text-[11px] font-semibold uppercase tracking-wider text-[#787D74] flex items-center gap-1.5">
              <BarChart2 className="w-3.5 h-3.5 text-[#526044]" />
              Full Tier Probability Distribution
            </h5>
            <div className="space-y-2">
              {Object.entries(result.tier_probabilities || {}).map(([tier, prob]) => (
                <div key={tier} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#333831]">{tier} Demand</span>
                    <span className="tabular-nums text-[#787D74]">{formatPercent(prob * 100, 1)}</span>
                  </div>
                  <div className="w-full bg-[#EDE8DF]/60 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${tier === result.predicted_tier ? 'bg-[#526044]' : 'bg-[#B58A63]'}`}
                      style={{ width: `${prob * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Academic Governance Limitation Notice */}
          <div className="p-3 rounded-lg bg-white border border-[#EDE8DF] text-xs text-[#787D74] space-y-1">
            <span className="font-semibold text-[#333831]">Statistical Rigor & Model Limitations:</span>
            <p className="leading-relaxed">
              Cross-validation demonstrates that the Random Forest model (24.4% accuracy) does not surpass the Dummy majority baseline (39.6% accuracy) due to extreme transaction sparsity across the 750 SKUs. Deterministic inventory reordering rules (<code>max(0, 2R - S)</code>) remain the sole authorized operational mechanism.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
