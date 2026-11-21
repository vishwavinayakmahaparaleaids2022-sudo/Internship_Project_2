'use client';

import { useState } from 'react';
import { AlertTriangle, Cpu, Play, CheckCircle2 } from 'lucide-react';
import { useApiData } from '@/hooks/useApiData';
import { fetchMLDemandEvaluation, predictDemandTier } from '@/lib/api/demand';
import type { MLDemandModelEvaluation, DemandTierPredictionResponse } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { formatPercent } from '@/lib/utils/formatting';

const CATEGORIES = [
  'Yoga', 'Running', 'Camping', 'Cricket', 'Skating', 'Fitness',
  'Hiking', 'Table Tennis', 'Badminton', 'Swimming', 'Boxing',
  'Football', 'Basketball', 'Cycling', 'Tennis',
];

const BRANDS = [
  'Domyos', 'Decathlon', "B'Twin", 'Quechua', 'WEDZE',
  'Kalenji', 'Nabaiji', 'Artengo', 'Perfly', 'Kipsta',
];

export default function MLDemandGovernanceCard() {
  const { data: evalData, loading, error, refetch } = useApiData<MLDemandModelEvaluation>(fetchMLDemandEvaluation);

  // Scenario Simulator State
  const [sportCategory, setSportCategory] = useState('Running');
  const [brand, setBrand] = useState('Kalenji');
  const [price, setPrice] = useState(2499);
  const [discountPct, setDiscountPct] = useState(10);
  const [rating, setRating] = useState(4.2);
  const [prediction, setPrediction] = useState<DemandTierPredictionResponse | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  const handleSimulate = async () => {
    setSimLoading(true);
    setSimError(null);
    try {
      const res = await predictDemandTier({
        sport_category: sportCategory,
        brand,
        price: Number(price),
        discount_pct: Number(discountPct) / 100,
        rating: Number(rating),
      });
      setPrediction(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Simulation failed';
      setSimError(msg);
    } finally {
      setSimLoading(false);
    }
  };

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const rfAcc = evalData?.selected_model_metrics?.accuracy ? evalData.selected_model_metrics.accuracy * 100 : 24.4;
  const dummyAcc = evalData?.majority_baseline_comparison?.accuracy ? evalData.majority_baseline_comparison.accuracy * 100 : 39.6;
  const macroF1 = evalData?.selected_model_metrics?.macro_f1 || 0.2225;

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionHeader title="Experimental ML Demand Classifier Governance" />
          <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Experimental
          </span>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Phase 3C.2 Random Forest classifier trained on pre-order catalog features. Governed by strict operational boundaries.
        </p>

        {/* Governance Alert Box */}
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 mb-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200/90 leading-relaxed">
              <span className="font-semibold text-amber-300">GOVERNANCE DIRECTIVE: </span>
              The machine learning demand model is restricted to experimental research. Due to extreme catalog transaction sparsity (750 SKUs across 750 orders), the model achieves <span className="font-semibold text-white">{rfAcc.toFixed(1)}% CV accuracy</span>, underperforming the majority-class baseline (<span className="font-semibold text-white">{dummyAcc.toFixed(1)}%</span>). All replenishment decisions must strictly use deterministic SCM rules.
            </div>
          </div>
        </div>

        {/* Model Metrics Benchmarks */}
        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800">
            <p className="text-[10px] text-slate-400 font-medium">RF CV Accuracy</p>
            <p className="text-sm font-bold text-amber-400 mt-0.5">{rfAcc.toFixed(1)}%</p>
            <p className="text-[9px] text-slate-500 mt-0.5">5-Fold Stratified</p>
          </div>
          <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800">
            <p className="text-[10px] text-slate-400 font-medium">Dummy Baseline</p>
            <p className="text-sm font-bold text-slate-300 mt-0.5">{dummyAcc.toFixed(1)}%</p>
            <p className="text-[9px] text-slate-500 mt-0.5">Majority Class</p>
          </div>
          <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800">
            <p className="text-[10px] text-slate-400 font-medium">Macro F1-Score</p>
            <p className="text-sm font-bold text-slate-300 mt-0.5">{macroF1.toFixed(4)}</p>
            <p className="text-[9px] text-slate-500 mt-0.5">4 Demand Tiers</p>
          </div>
        </div>

        {/* What-If Simulator Form */}
        <div className="pt-3 border-t border-slate-700/40">
          <div className="flex items-center gap-1.5 mb-2.5">
            <Cpu className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-slate-200">Scenario What-If Demand Simulator</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Sport Category</label>
              <select
                value={sportCategory}
                onChange={(e) => setSportCategory(e.target.value)}
                className="w-full bg-slate-900/80 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Brand</label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full bg-slate-900/80 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              >
                {BRANDS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Price (₹)</label>
              <input
                type="number"
                min={499}
                max={15000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full bg-slate-900/80 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Discount %</label>
              <input
                type="number"
                min={0}
                max={30}
                value={discountPct}
                onChange={(e) => setDiscountPct(Number(e.target.value))}
                className="w-full bg-slate-900/80 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Rating (1-5)</label>
              <input
                type="number"
                step="0.1"
                min={1}
                max={5}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full bg-slate-900/80 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleSimulate}
                disabled={simLoading}
                className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-medium py-1 px-3 rounded text-xs transition-colors"
              >
                <Play className="w-3 h-3 fill-white" />
                {simLoading ? 'Predicting...' : 'Simulate'}
              </button>
            </div>
          </div>

          {simError && (
            <p className="text-xs text-rose-400 mb-2">{simError}</p>
          )}

          {/* Simulation Output */}
          {prediction && (
            <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400">Predicted Demand Tier:</span>
                <span className="font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  {prediction.predicted_tier} Demand ({formatPercent(prediction.confidence * 100)} conf)
                </span>
              </div>

              {/* Class Probabilities */}
              <div className="space-y-1">
                {Object.entries(prediction.tier_probabilities).map(([tierName, prob]) => (
                  <div key={tierName} className="flex items-center gap-2 text-[11px]">
                    <span className="w-16 text-slate-400 text-right">{tierName}:</span>
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${prob * 100}%` }}
                      />
                    </div>
                    <span className="w-10 text-slate-300 font-mono text-right">{formatPercent(prob * 100)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-[10px] text-slate-500 italic mt-3 pt-2 border-t border-slate-800/80">
        * Simulator evaluates hypothetical catalog parameters via real-time Random Forest inference.
      </p>
    </div>
  );
}
