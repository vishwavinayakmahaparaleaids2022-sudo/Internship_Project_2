'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  PackageSearch,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Layers,
  Clock,
  RotateCcw,
} from 'lucide-react';
import type { ProductDemandItem, ProductDemandListResponse } from '@/types/api';
import { fetchDemandProducts } from '@/lib/api/demand';
import { formatCurrency, formatNumber } from '@/lib/utils/formatting';
import SectionHeader from '@/components/ui/SectionHeader';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import EmptyState from '@/components/ui/EmptyState';
import ProductDetailModal from './ProductDetailModal';

const CATEGORIES = [
  'All Categories', 'Yoga', 'Running', 'Camping', 'Cricket', 'Skating', 'Fitness',
  'Hiking', 'Table Tennis', 'Badminton', 'Swimming', 'Boxing',
  'Football', 'Basketball', 'Cycling', 'Tennis',
];

const BRANDS = [
  'All Brands', 'Domyos', 'Decathlon', "B'Twin", 'Quechua', 'WEDZE',
  'Kalenji', 'Nabaiji', 'Artengo', 'Perfly', 'Kipsta',
];

const DEMAND_TIERS = ['All Tiers', 'Zero', 'Low', 'Moderate', 'High'];
const ABC_CLASSES = ['All ABC', 'A', 'B', 'C'];
const STOCK_STATUSES = [
  { label: 'All Stock', value: 'all' },
  { label: 'Low Stock (< Reorder)', value: 'low_stock' },
  { label: 'Reorder Needed', value: 'reorder_required' },
];
const SCM_PRIORITIES = [
  { label: 'All Priorities', value: 'all' },
  { label: 'Critical Expedite (26)', value: 'CRITICAL_EXPEDITE' },
  { label: 'Standard Reorder (65)', value: 'REORDER_STANDARD' },
  { label: 'Healthy Stock (74)', value: 'HEALTHY' },
  { label: 'Overstocked (347)', value: 'OVERSTOCKED' },
  { label: 'Zero-Demand Review (238)', value: 'ZERO_DEMAND_REVIEW' },
];

const SORT_OPTIONS = [
  { label: 'Revenue', value: 'revenue' },
  { label: 'Units Sold', value: 'units' },
  { label: 'Orders', value: 'orders' },
  { label: 'Stock', value: 'stock' },
  { label: 'Price', value: 'price' },
  { label: 'Rating', value: 'rating' },
  { label: 'SVI Risk', value: 'svi' },
  { label: 'Replenish Units', value: 'replenishment' },
];

const PRIORITY_BADGES: Record<string, { label: string; bg: string }> = {
  CRITICAL_EXPEDITE: { label: 'Crit Expedite', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
  REORDER_STANDARD: { label: 'Std Reorder', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  HEALTHY: { label: 'Healthy', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  OVERSTOCKED: { label: 'Overstocked', bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
  ZERO_DEMAND_REVIEW: { label: 'Zero Review', bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' },
};

const ABC_BADGES: Record<string, string> = {
  A: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  B: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  C: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

const TIER_BADGES: Record<string, string> = {
  Zero: 'bg-slate-700/40 text-slate-300 border-slate-600',
  Low: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  Moderate: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  High: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

export default function ProductCatalogTable() {
  // Query state
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [brand, setBrand] = useState('All Brands');
  const [demandTier, setDemandTier] = useState('All Tiers');
  const [abcClass, setAbcClass] = useState('All ABC');
  const [stockStatus, setStockStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [sortBy, setSortBy] = useState('revenue');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Data state
  const [data, setData] = useState<ProductDemandListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal inspection state
  const [selectedProduct, setSelectedProduct] = useState<ProductDemandItem | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDemandProducts({
        page,
        pageSize,
        search: debouncedSearch || undefined,
        category: category !== 'All Categories' ? category : undefined,
        brand: brand !== 'All Brands' ? brand : undefined,
        demandTier: demandTier !== 'All Tiers' ? demandTier : undefined,
        abcClass: abcClass !== 'All ABC' ? abcClass : undefined,
        priority: priority !== 'all' ? priority : undefined,
        isLowStock: stockStatus === 'low_stock' ? true : undefined,
        reorderRequired: stockStatus === 'reorder_required' ? true : undefined,
        sortBy,
        sortDir,
      });
      setData(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load product catalog';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, category, brand, demandTier, abcClass, stockStatus, priority, sortBy, sortDir]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategory('All Categories');
    setBrand('All Brands');
    setDemandTier('All Tiers');
    setAbcClass('All ABC');
    setStockStatus('all');
    setPriority('all');
    setSortBy('revenue');
    setSortDir('desc');
    setPage(1);
  };

  const hasActiveFilters =
    search !== '' ||
    category !== 'All Categories' ||
    brand !== 'All Brands' ||
    demandTier !== 'All Tiers' ||
    abcClass !== 'All ABC' ||
    stockStatus !== 'all' ||
    priority !== 'all';

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 overflow-hidden min-w-0">
      {/* Title & Sorting Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <SectionHeader title="Product Catalog Explorer" />
            <span className="text-xs text-slate-400 font-medium">
              {data ? `${formatNumber(data.total_count)} matching SKUs` : '750 SKUs'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Interactive SKU management matrix with server-side multi-filter queries, SCM priority badges, and drilldown inspection.
          </p>
        </div>

        {/* Sort Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" /> Sort:
          </span>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="bg-slate-900 border border-slate-700/70 rounded-md px-2.5 py-1 text-slate-200 focus:outline-none focus:border-blue-500 text-xs"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => setSortDir(sortDir === 'desc' ? 'asc' : 'desc')}
            className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700/70 text-slate-300 hover:text-white font-mono text-xs transition-colors"
            title={`Direction: ${sortDir.toUpperCase()}`}
          >
            {sortDir === 'desc' ? 'DESC ↓' : 'ASC ↑'}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5 mb-4">
        {/* Search */}
        <div className="relative sm:col-span-2">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search SKU name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/80 border border-slate-700/60 rounded-md pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        {/* Category */}
        <div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="w-full bg-slate-900/80 border border-slate-700/60 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Brand */}
        <div>
          <select
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setPage(1);
            }}
            className="w-full bg-slate-900/80 border border-slate-700/60 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {BRANDS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

        {/* Demand Tier */}
        <div>
          <select
            value={demandTier}
            onChange={(e) => {
              setDemandTier(e.target.value);
              setPage(1);
            }}
            className="w-full bg-slate-900/80 border border-slate-700/60 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {DEMAND_TIERS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* ABC Class */}
        <div>
          <select
            value={abcClass}
            onChange={(e) => {
              setAbcClass(e.target.value);
              setPage(1);
            }}
            className="w-full bg-slate-900/80 border border-slate-700/60 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {ABC_CLASSES.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        {/* Priority */}
        <div>
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className="w-full bg-slate-900/80 border border-slate-700/60 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {SCM_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex items-center gap-2 mb-3 text-xs">
          <span className="text-slate-400">Filters active:</span>
          <button
            onClick={resetFilters}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700/40 text-slate-300 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3 h-3" /> Reset all filters
          </button>
        </div>
      )}

      {/* Table Content */}
      {loading ? (
        <LoadingSkeleton rows={10} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          message="No products match the selected search, category, brand, tier, or priority filters."
          icon={<PackageSearch className="w-8 h-8 text-slate-600 mb-2" />}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-700/60 text-slate-400 text-xs">
                <th className="text-left py-2.5 px-3 font-semibold uppercase tracking-wider w-12">Rank</th>
                <th className="text-left py-2.5 px-3 font-semibold uppercase tracking-wider">Product Name</th>
                <th className="text-left py-2.5 px-3 font-semibold uppercase tracking-wider hidden md:table-cell">Category</th>
                <th className="text-left py-2.5 px-3 font-semibold uppercase tracking-wider hidden lg:table-cell">Brand</th>
                <th className="text-right py-2.5 px-3 font-semibold uppercase tracking-wider">Price</th>
                <th className="text-right py-2.5 px-3 font-semibold uppercase tracking-wider">Stock</th>
                <th className="text-right py-2.5 px-3 font-semibold uppercase tracking-wider">Orders</th>
                <th className="text-right py-2.5 px-3 font-semibold uppercase tracking-wider">Units</th>
                <th className="text-right py-2.5 px-3 font-semibold uppercase tracking-wider">Gross Revenue</th>
                <th className="text-center py-2.5 px-2 font-semibold uppercase tracking-wider">Tier</th>
                <th className="text-center py-2.5 px-2 font-semibold uppercase tracking-wider">ABC</th>
                <th className="text-center py-2.5 px-3 font-semibold uppercase tracking-wider">Priority</th>
                <th className="text-center py-2.5 px-2 font-semibold uppercase tracking-wider w-16">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {data.items.map((prod, idx) => {
                const rankNum = (data.offset || 0) + idx + 1;
                const prio = PRIORITY_BADGES[prod.replenishment_priority] || PRIORITY_BADGES.HEALTHY;

                return (
                  <tr
                    key={prod.product_id}
                    onClick={() => setSelectedProduct(prod)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedProduct(prod);
                      }
                    }}
                    className="hover:bg-slate-700/30 transition-colors cursor-pointer group focus:outline-none focus:bg-slate-700/40"
                  >
                    <td className="py-2.5 px-3 text-slate-500 font-mono text-xs">#{rankNum}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-200 group-hover:text-blue-400 transition-colors">
                        {prod.product_name}
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">ID: {prod.product_id}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 hidden md:table-cell">{prod.sport_category}</td>
                    <td className="py-2.5 px-3 text-slate-400 hidden lg:table-cell">{prod.brand}</td>
                    <td className="py-2.5 px-3 text-right font-medium text-slate-200">{formatCurrency(prod.price)}</td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`font-medium ${prod.is_low_stock ? 'text-amber-400 font-semibold' : 'text-slate-300'}`}>
                        {formatNumber(prod.current_stock)}
                      </span>
                      {prod.is_low_stock && (
                        <p className="text-[9px] text-amber-500">Low Stock</p>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-300">{formatNumber(prod.total_orders)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300">{formatNumber(prod.total_units_sold)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-400">
                      {formatCurrency(prod.total_gross_revenue)}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${TIER_BADGES[prod.demand_tier] || TIER_BADGES.Low}`}>
                        {prod.demand_tier}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${ABC_BADGES[prod.abc_classification] || ABC_BADGES.C}`}>
                        {prod.abc_classification}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`text-[10px] px-2 py-0.5 rounded border font-medium whitespace-nowrap ${prio.bg}`}>
                        {prio.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProduct(prod);
                        }}
                        className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                        title="View SKU Details"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      {data && data.total_count > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-700/60 text-xs text-slate-400">
          <div>
            Showing <span className="font-semibold text-slate-200">{(data.offset || 0) + 1}</span> to{' '}
            <span className="font-semibold text-slate-200">
              {Math.min((data.offset || 0) + data.returned_count, data.total_count)}
            </span>{' '}
            of <span className="font-semibold text-slate-200">{formatNumber(data.total_count)}</span> items
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <span className="px-2 font-mono text-slate-300">
              {page} / {data.total_pages || 1}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(data.total_pages || 1, p + 1))}
              disabled={page >= (data.total_pages || 1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}
