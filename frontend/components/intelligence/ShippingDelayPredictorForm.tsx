'use client';

import { useState } from 'react';
import { Truck, AlertTriangle, CheckCircle2, Clock, Play, RefreshCw } from 'lucide-react';
import type { ShippingDelayPredictionRequest, ShippingDelayPredictionResponse } from '@/types/api';
import { predictShippingDelay } from '@/lib/api/intelligence';
import { formatPercent } from '@/lib/utils/formatting';

const DEFAULT_PAYLOAD: ShippingDelayPredictionRequest = {
  shipping_method: 'Standard',
  delivery_location: 'Bangalore',
  sport_category: 'Running',
  brand: 'Kalenji',
  customer_profile: 'Adult',
  customer_segment: 'Regular',
  shipping_cost: 50.0,
  order_amount: 2500.0,
  quantity: 2,
  unit_price: 1250.0,
  discount_pct: 10.0,
  planned_lead_time_days: 3,
  order_month: 4,
  order_day_of_week: 2, // Tuesday
  decision_threshold: 0.50,
};

const CITIES = ['Bangalore', 'Mumbai', 'Delhi', 'Chennai', 'Hyderabad', 'Pune', 'Kolkata', 'Ahmedabad'];
const METHODS = ['Standard', 'Express', 'Same Day'];
const CATEGORIES = ['Running', 'Swimming', 'Football', 'Cricket', 'Badminton', 'Yoga', 'Hiking', 'Cycling', 'Camping', 'Fitness'];
const BRANDS = ['Kalenji', 'Nabaiji', 'Kipsta', 'Quechua', 'Domyos', 'Btwin', 'Artengo', 'Inesis'];
const PROFILES = ['Adult', 'Young Adult', 'Mature'];
const SEGMENTS = ['Regular', 'Premium', 'New', 'Occasional'];

export default function ShippingDelayPredictorForm() {
  const [formData, setFormData] = useState<ShippingDelayPredictionRequest>(DEFAULT_PAYLOAD);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ShippingDelayPredictionResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await predictShippingDelay(formData);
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
          <div className="p-1.5 rounded-lg bg-[#F7F6F0] border border-[#EDE8DF] text-[#526044]">
            <Truck className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C88E72] bg-[#FAF5F2] px-2.5 py-0.5 rounded-full border border-[#E8DEC8]">
            Experimental Model
          </span>
        </div>
        <h3 className="text-base font-bold text-[#333831] mt-1">
          Order Shipping Delay Latency Predictor
        </h3>
        <p className="text-xs text-[#787D74] mt-0.5">
          Logistic Regression classifier estimating carrier dispatch delay probability from pre-transit order features.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 text-xs">
          <div>
            <label className="block font-medium text-[#333831] mb-1">Shipping Method</label>
            <select
              value={formData.shipping_method}
              onChange={(e) => setFormData({ ...formData, shipping_method: e.target.value })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            >
              {METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Destination City</label>
            <select
              value={formData.delivery_location}
              onChange={(e) => setFormData({ ...formData, delivery_location: e.target.value })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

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
            <label className="block font-medium text-[#333831] mb-1">Customer Profile</label>
            <select
              value={formData.customer_profile}
              onChange={(e) => setFormData({ ...formData, customer_profile: e.target.value })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            >
              {PROFILES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Customer Segment</label>
            <select
              value={formData.customer_segment}
              onChange={(e) => setFormData({ ...formData, customer_segment: e.target.value })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            >
              {SEGMENTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Order Value (₹)</label>
            <input
              type="number"
              min="1"
              value={formData.order_amount}
              onChange={(e) => setFormData({ ...formData, order_amount: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Planned Lead Time (Days)</label>
            <input
              type="number"
              min="1"
              max="14"
              value={formData.planned_lead_time_days}
              onChange={(e) => setFormData({ ...formData, planned_lead_time_days: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#EDE8DF] bg-[#FAF9F5] px-3 py-2 text-[#333831] focus:outline-none focus:border-[#526044]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#333831] mb-1">Decision Threshold (Cutoff)</label>
            <input
              type="number"
              step="0.05"
              min="0.1"
              max="0.9"
              value={formData.decision_threshold}
              onChange={(e) => setFormData({ ...formData, decision_threshold: Number(e.target.value) })}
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
              <span>Evaluating Model Inference…</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>Predict Delivery Latency Risk</span>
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
              <span className="text-[11px] text-[#787D74]">Predicted Outcome</span>
              <p className={`text-base font-bold ${result.is_delayed ? 'text-[#C88E72]' : 'text-[#526044]'}`}>
                {result.is_delayed ? 'Delay Predicted' : 'On-Time Delivery'}
              </p>
              <span className="text-[10px] text-[#9A9E95]">Cutoff: {result.decision_threshold.toFixed(2)}</span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-[#EDE8DF] space-y-1">
              <span className="text-[11px] text-[#787D74]">Delay Probability</span>
              <p className="text-base font-bold text-[#333831]">
                {formatPercent(result.delay_probability * 100, 1)}
              </p>
              <span className="text-[10px] text-[#9A9E95]">On-Time: {formatPercent(result.on_time_probability * 100, 1)}</span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-[#EDE8DF] space-y-1">
              <span className="text-[11px] text-[#787D74]">Risk Tier</span>
              <p className={`text-base font-bold ${result.risk_level === 'High' ? 'text-[#C88E72]' : 'text-[#526044]'}`}>
                {result.risk_level} Risk
              </p>
              <span className="text-[10px] text-[#9A9E95]">{result.model_name}</span>
            </div>
          </div>

          {/* Probability Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-[#787D74]">
              <span>On-Time: {formatPercent(result.on_time_probability * 100, 1)}</span>
              <span>Delay: {formatPercent(result.delay_probability * 100, 1)}</span>
            </div>
            <div className="h-2 rounded-full bg-[#EDE8DF] overflow-hidden flex">
              <div
                className="bg-[#526044] h-full"
                style={{ width: `${result.on_time_probability * 100}%` }}
              />
              <div
                className="bg-[#C88E72] h-full"
                style={{ width: `${result.delay_probability * 100}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white border border-[#EDE8DF] text-xs space-y-1">
            <span className="font-semibold text-[#333831]">Operational Recommendation:</span>
            <p className="text-[#787D74] leading-relaxed">{result.operational_recommendation}</p>
          </div>
        </div>
      )}
    </div>
  );
}
