'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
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
  CRITICAL_EXPEDITE: { label: 'Crit Expedite', bg: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]' },
  REORDER_STANDARD: { label: 'Std Reorder', bg: 'bg-[#F9F5EC] text-[#7A5B30] border-[#E5D7B8]' },
  HEALTHY: { label: 'Healthy', bg: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]' },
  OVERSTOCKED: { label: 'Overstocked', bg: 'bg-[#F0F4EE] text-[#4A5D44] border-[#CAD8C5]' },
  ZERO_DEMAND_REVIEW: { label: 'Zero Review', bg: 'bg-[#F4F3F0] text-[#52564E] border-[#D8D4CC]' },
};

const ABC_BADGES: Record<string, string> = {
  A: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  B: 'bg-[#F4F6F1] text-[#7E8F6A] border-[#CAD8C5]',
  C: 'bg-[#F7F6F0] text-[#787D74] border-[#E2DDD2]',
};

const TIER_BADGES: Record<string, string> = {
  Zero: 'bg-[#F7F6F0] text-[#787D74] border-[#E2DDD2]',
  Low: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  Moderate: 'bg-[#F0F4EE] text-[#4A5D44] border-[#CAD8C5]',
  High: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]',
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
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0">
      {/* Title & Sorting Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#EDE8DF]">
        <div>
          <div className="flex items-center gap-2">
            <SectionHeader 
              title="Product Catalog Explorer" 
              description="Master data explorer across all 750 SKUs, inventory health metrics, and demand velocity" 
            />
          </div>
        </div>

        {/* Sort Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#787D74] font-medium">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-xs text-[#333831] focus:outline-hidden focus:border-[#7E8F6A] cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[#E2DDD2] bg-[#F7F6F0] text-[#333831] hover:bg-[#EAE6DC] font-medium transition-colors"
          >
            {sortDir === 'desc' ? 'Descending (High to Low)' : 'Ascending (Low to High)'}
          </button>
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 my-4">
        {/* Search */}
        <div className="col-span-2 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#787D74]" />
          <input
            type="text"
            placeholder="Search SKU name or ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg text-xs text-[#333831] placeholder-[#787D74] focus:outline-hidden focus:border-[#7E8F6A]"
          />
        </div>

        {/* Category */}
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-xs text-[#333831] focus:outline-hidden focus:border-[#7E8F6A] truncate"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {/* Brand */}
        <select
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setPage(1);
          }}
          className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-xs text-[#333831] focus:outline-hidden focus:border-[#7E8F6A] truncate"
        >
          {BRANDS.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>

        {/* Demand Tier */}
        <select
          value={demandTier}
          onChange={(e) => {
            setDemandTier(e.target.value);
            setPage(1);
          }}
          className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-xs text-[#333831] focus:outline-hidden focus:border-[#7E8F6A]"
        >
          {DEMAND_TIERS.map((t) => (
            <option key={t} value={t}>{t === 'All Tiers' ? 'All Tiers' : `${t} Demand`}</option>
          ))}
        </select>

        {/* SCM Priority */}
        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-xs text-[#333831] focus:outline-hidden focus:border-[#7E8F6A] truncate"
        >
          {SCM_PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>

        {/* Reset Filter Button */}
        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD2] bg-[#FAF8F5] text-xs font-semibold text-[#526044] hover:bg-[#E8EDE4] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>

      {/* Table Content */}
      {loading ? (
        <LoadingSkeleton rows={10} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No Products Found"
          description="Try adjusting your search query, sport category, or priority filters."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2DDD2] bg-[#FAF8F5] text-[#787D74]">
                <th className="py-3 px-3 font-semibold uppercase tracking-wider w-12">#</th>
                <th className="py-3 px-3 font-semibold uppercase tracking-wider">Product Name</th>
                <th className="py-3 px-3 font-semibold uppercase tracking-wider hidden md:table-cell">Category</th>
                <th className="py-3 px-3 font-semibold uppercase tracking-wider hidden lg:table-cell">Brand</th>
                <th className="text-right py-3 px-3 font-semibold uppercase tracking-wider">Price</th>
                <th className="text-right py-3 px-3 font-semibold uppercase tracking-wider">Stock</th>
                <th className="text-right py-3 px-3 font-semibold uppercase tracking-wider">Orders</th>
                <th className="text-right py-3 px-3 font-semibold uppercase tracking-wider">Units</th>
                <th className="text-right py-3 px-3 font-semibold uppercase tracking-wider">Gross Revenue</th>
                <th className="text-center py-3 px-2 font-semibold uppercase tracking-wider">Tier</th>
                <th className="text-center py-3 px-2 font-semibold uppercase tracking-wider">ABC</th>
                <th className="text-center py-3 px-3 font-semibold uppercase tracking-wider">Priority</th>
                <th className="text-center py-3 px-2 font-semibold uppercase tracking-wider w-16">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE8DF]">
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
                    className="hover:bg-[#F7F6F0]/80 transition-colors cursor-pointer group focus:outline-hidden focus:bg-[#F7F6F0]"
                  >
                    <td className="py-3 px-3 text-[#787D74] font-medium text-xs">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#F7F6F0] border border-[#EAE6DC]">
                        {rankNum}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#333831] group-hover:text-[#526044] transition-colors">
                        {prod.product_name}
                      </div>
                      <span className="text-[10px] text-[#787D74] font-mono">ID: {prod.product_id}</span>
                    </td>
                    <td className="py-3 px-3 text-[#526044] font-medium hidden md:table-cell">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#E8EDE4] border border-[#CAD8C5]">
                        {prod.sport_category}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#787D74] hidden lg:table-cell">{prod.brand}</td>
                    <td className="py-3 px-3 text-right font-medium text-[#333831] tabular-nums">{formatCurrency(prod.price)}</td>
                    <td className="py-3 px-3 text-right">
                      <span className={`font-semibold tabular-nums ${prod.is_low_stock ? 'text-[#C88E72]' : 'text-[#333831]'}`}>
                        {formatNumber(prod.current_stock)}
                      </span>
                      {prod.is_low_stock && (
                        <p className="text-[9px] text-[#C88E72] font-medium">Low Stock</p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-[#787D74] tabular-nums font-medium">{formatNumber(prod.total_orders)}</td>
                    <td className="py-3 px-3 text-right text-[#787D74] tabular-nums font-medium">{formatNumber(prod.total_units_sold)}</td>
                    <td className="py-3 px-3 text-right font-semibold text-[#333831] tabular-nums">
                      {formatCurrency(prod.total_gross_revenue)}
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${TIER_BADGES[prod.demand_tier] || TIER_BADGES.Low}`}>
                        {prod.demand_tier}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${ABC_BADGES[prod.abc_classification] || ABC_BADGES.C}`}>
                        {prod.abc_classification}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium whitespace-nowrap ${prio.bg}`}>
                        {prio.label}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProduct(prod);
                        }}
                        className="p-1.5 rounded-md hover:bg-[#E8EDE4] text-[#787D74] hover:text-[#526044] transition-colors"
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
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 mt-4 border-t border-[#EDE8DF] text-xs text-[#787D74]">
          <div>
            Showing <span className="font-semibold text-[#333831]">{(data.offset || 0) + 1}</span> to{' '}
            <span className="font-semibold text-[#333831]">
              {Math.min((data.offset || 0) + data.returned_count, data.total_count)}
            </span>{' '}
            of <span className="font-semibold text-[#333831]">{formatNumber(data.total_count)}</span> items
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DDD2] bg-white text-[#787D74] hover:text-[#333831] hover:bg-[#F7F6F0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <span className="px-3 py-1 font-semibold text-[#333831] bg-[#F7F6F0] border border-[#EAE6DC] rounded-lg">
              {page} / {data.total_pages || 1}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(data.total_pages || 1, p + 1))}
              disabled={page >= (data.total_pages || 1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DDD2] bg-white text-[#787D74] hover:text-[#333831] hover:bg-[#F7F6F0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
