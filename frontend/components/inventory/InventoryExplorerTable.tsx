'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  RotateCcw,
  Eye,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Package,
  ClockAlert,
} from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import EmptyState from '@/components/ui/EmptyState';
import { formatNumber } from '@/lib/utils/formatting';
import { fetchDemandProducts } from '@/lib/api/demand';
import type { ProductDemandItem, ProductDemandListResponse, ProductDemandQueryParams } from '@/types/api';

interface InventoryExplorerTableProps {
  onSelectSku: (productId: number) => void;
}

const CATEGORIES = [
  'All Categories',
  'Badminton',
  'Basketball',
  'Boxing',
  'Camping',
  'Cricket',
  'Cycling',
  'Fitness',
  'Football',
  'Hiking',
  'Running',
  'Skating',
  'Swimming',
  'Table Tennis',
  'Tennis',
  'Yoga',
];

const BRANDS = [
  'All Brands',
  'Artengo',
  "B'Twin",
  'Decathlon',
  'Domyos',
  'Kalenji',
  'Kipsta',
  'Nabaiji',
  'Perfly',
  'Quechua',
  'WEDZE',
];

const SCM_PRIORITIES = [
  { label: 'All SCM Priorities', value: '' },
  { label: 'Critical Expedite (26)', value: 'CRITICAL_EXPEDITE' },
  { label: 'Standard Reorder (65)', value: 'REORDER_STANDARD' },
  { label: 'Healthy Buffer (74)', value: 'HEALTHY' },
  { label: 'Overstocked (347)', value: 'OVERSTOCKED' },
  { label: 'Zero-Demand Review (238)', value: 'ZERO_DEMAND_REVIEW' },
];

const DEMAND_TIERS = [
  { label: 'All Demand Tiers', value: '' },
  { label: 'High Demand (56)', value: 'High' },
  { label: 'Moderate Demand (132)', value: 'Moderate' },
  { label: 'Low Demand (297)', value: 'Low' },
  { label: 'Zero Demand (265)', value: 'Zero' },
];

const ABC_TIERS = [
  { label: 'All ABC Classes', value: '' },
  { label: 'Class A (80% Revenue)', value: 'A' },
  { label: 'Class B (15% Revenue)', value: 'B' },
  { label: 'Class C (5% Revenue)', value: 'C' },
];

const STOCK_STATUS_OPTIONS = [
  { label: 'All Stock Levels', value: '' },
  { label: 'Low-Stock Alert Only (91)', value: 'low' },
  { label: 'Healthy Stock Buffer', value: 'healthy' },
];

const SORT_OPTIONS = [
  { label: 'Current Stock (High → Low)', field: 'stock', dir: 'desc' },
  { label: 'Current Stock (Low → High)', field: 'stock', dir: 'asc' },
  { label: 'Stockout Vulnerability (SVI)', field: 'svi', dir: 'desc' },
  { label: 'Replenishment Needed', field: 'replenishment', dir: 'desc' },
  { label: 'Units Sold (Velocity)', field: 'units', dir: 'desc' },
  { label: 'Catalog Price', field: 'price', dir: 'desc' },
] as const;

const PRIORITY_BADGES: Record<string, { label: string; badge: string; icon: React.ComponentType<{ className?: string }> }> = {
  CRITICAL_EXPEDITE: { label: 'Crit Expedite', badge: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]', icon: ShieldAlert },
  REORDER_STANDARD: { label: 'Std Reorder', badge: 'bg-[#F9F5EC] text-[#7A5B30] border-[#E5D7B8]', icon: AlertTriangle },
  HEALTHY: { label: 'Healthy', badge: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]', icon: CheckCircle2 },
  OVERSTOCKED: { label: 'Overstocked', badge: 'bg-[#F0F4EE] text-[#4A5D44] border-[#CAD8C5]', icon: Package },
  ZERO_DEMAND_REVIEW: { label: 'Zero Review', badge: 'bg-[#F4F3F0] text-[#52564E] border-[#D8D4CC]', icon: ClockAlert },
};

const ABC_BADGES: Record<string, string> = {
  A: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  B: 'bg-[#F4F6F1] text-[#7E8F6A] border-[#CAD8C5]',
  C: 'bg-[#FAF8F5] text-[#787D74] border-[#E2DDD2]',
};

export default function InventoryExplorerTable({ onSelectSku }: InventoryExplorerTableProps) {
  const [data, setData] = useState<ProductDemandListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & State
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [selectedDemandTier, setSelectedDemandTier] = useState('');
  const [selectedAbcTier, setSelectedAbcTier] = useState('');
  const [selectedStockStatus, setSelectedStockStatus] = useState('');
  const [sortBy, setSortBy] = useState('stock');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const isLowStockParam =
        selectedStockStatus === 'low'
          ? true
          : selectedStockStatus === 'healthy'
          ? false
          : undefined;

      const params: ProductDemandQueryParams = {
        page,
        pageSize,
        search: search.trim() || undefined,
        category: selectedCategory && selectedCategory !== 'All Categories' ? selectedCategory : undefined,
        brand: selectedBrand && selectedBrand !== 'All Brands' ? selectedBrand : undefined,
        priority: selectedPriority || undefined,
        demandTier: selectedDemandTier || undefined,
        abcClass: selectedAbcTier || undefined,
        isLowStock: isLowStockParam,
        sortBy,
        sortDir,
      };

      const res = await fetchDemandProducts(params);
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load master inventory explorer');
    } finally {
      setLoading(false);
    }
  }, [
    page,
    search,
    selectedCategory,
    selectedBrand,
    selectedPriority,
    selectedDemandTier,
    selectedAbcTier,
    selectedStockStatus,
    sortBy,
    sortDir,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedBrand('');
    setSelectedPriority('');
    setSelectedDemandTier('');
    setSelectedAbcTier('');
    setSelectedStockStatus('');
    setSortBy('stock');
    setSortDir('desc');
    setPage(1);
  };

  const handleSortToggle = (field: string) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  const totalPages = data?.total_pages || Math.ceil((data?.total_count || 750) / pageSize);

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EDE8DF]">
        <SectionHeader
          title="Master Inventory & SKU Explorer"
          description="Catalog-wide inventory surveillance across all 750 SKUs, safety thresholds, and SCM priorities"
          action={
            <span className="text-xs font-semibold text-[#526044] bg-[#E8EDE4] px-3 py-1 rounded-full border border-[#CAD8C5]">
              Showing {data?.items.length || 0} of {data?.total_count || 750} SKUs
            </span>
          }
        />
      </div>

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#787D74] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by SKU name or ID…"
              aria-label="Search catalog products by name or ID"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg pl-9 pr-4 py-2 text-xs text-[#333831] placeholder-[#787D74] focus:outline-hidden focus:border-[#7E8F6A]"
            />
          </div>

          {/* Reset Filters */}
          {(search ||
            selectedCategory ||
            selectedBrand ||
            selectedPriority ||
            selectedDemandTier ||
            selectedAbcTier ||
            selectedStockStatus) && (
            <button
              onClick={handleResetFilters}
              aria-label="Reset all search and filter criteria"
              className="flex items-center gap-1.5 px-3 py-2 bg-[#FAF8F5] hover:bg-[#E8EDE4] text-[#526044] text-xs font-semibold rounded-lg border border-[#E2DDD2] transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            aria-label="Filter by Sport Category"
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-[#333831] focus:outline-hidden focus:border-[#7E8F6A]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Brand Filter */}
          <select
            value={selectedBrand}
            aria-label="Filter by Brand"
            onChange={(e) => {
              setSelectedBrand(e.target.value);
              setPage(1);
            }}
            className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-[#333831] focus:outline-hidden focus:border-[#7E8F6A]"
          >
            {BRANDS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          {/* SCM Priority */}
          <select
            value={selectedPriority}
            aria-label="Filter by SCM Priority"
            onChange={(e) => {
              setSelectedPriority(e.target.value);
              setPage(1);
            }}
            className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-[#333831] focus:outline-hidden focus:border-[#7E8F6A]"
          >
            {SCM_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          {/* Demand Tier */}
          <select
            value={selectedDemandTier}
            aria-label="Filter by Demand Tier"
            onChange={(e) => {
              setSelectedDemandTier(e.target.value);
              setPage(1);
            }}
            className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-[#333831] focus:outline-hidden focus:border-[#7E8F6A]"
          >
            {DEMAND_TIERS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          {/* ABC Class */}
          <select
            value={selectedAbcTier}
            aria-label="Filter by ABC Class"
            onChange={(e) => {
              setSelectedAbcTier(e.target.value);
              setPage(1);
            }}
            className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-[#333831] focus:outline-hidden focus:border-[#7E8F6A]"
          >
            {ABC_TIERS.map((abc) => (
              <option key={abc.value} value={abc.value}>
                {abc.label}
              </option>
            ))}
          </select>

          {/* Stock Status */}
          <select
            value={selectedStockStatus}
            aria-label="Filter by Stock Status"
            onChange={(e) => {
              setSelectedStockStatus(e.target.value);
              setPage(1);
            }}
            className="bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg px-2.5 py-1.5 text-[#333831] focus:outline-hidden focus:border-[#7E8F6A]"
          >
            {STOCK_STATUS_OPTIONS.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FAF8F5] text-[#787D74] border-b border-[#E2DDD2]">
            <tr>
              <th className="py-3 px-3 font-semibold uppercase tracking-wider">SKU / Product</th>
              <th className="py-3 px-3 font-semibold uppercase tracking-wider">Category</th>
              <th className="py-3 px-3 font-semibold uppercase tracking-wider">Brand</th>
              <th
                onClick={() => handleSortToggle('stock')}
                className="py-3 px-3 text-right cursor-pointer hover:text-[#333831] transition-colors"
              >
                <div className="flex items-center justify-end gap-1 font-semibold uppercase tracking-wider">
                  <span>Stock</span>
                  <ArrowUpDown className="w-3 h-3 text-[#787D74]" />
                </div>
              </th>
              <th className="py-3 px-3 text-right font-semibold uppercase tracking-wider">Reorder Point</th>
              <th
                onClick={() => handleSortToggle('replenishment')}
                className="py-3 px-3 text-right cursor-pointer hover:text-[#333831] transition-colors"
              >
                <div className="flex items-center justify-end gap-1 font-semibold uppercase tracking-wider">
                  <span>Replenish (2R-S)</span>
                  <ArrowUpDown className="w-3 h-3 text-[#787D74]" />
                </div>
              </th>
              <th
                onClick={() => handleSortToggle('svi')}
                className="py-3 px-3 text-right cursor-pointer hover:text-[#333831] transition-colors"
              >
                <div className="flex items-center justify-end gap-1 font-semibold uppercase tracking-wider">
                  <span>SVI</span>
                  <ArrowUpDown className="w-3 h-3 text-[#787D74]" />
                </div>
              </th>
              <th className="py-3 px-3 text-center font-semibold uppercase tracking-wider">Priority</th>
              <th className="py-3 px-3 text-center font-semibold uppercase tracking-wider">ABC</th>
              <th className="py-3 px-3 text-center font-semibold uppercase tracking-wider">Demand</th>
              <th className="py-3 px-3 text-center font-semibold uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE8DF]">
            {loading ? (
              <tr>
                <td colSpan={11} className="py-8 text-center px-4">
                  <LoadingSkeleton rows={6} />
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={11} className="py-8 text-center text-[#C88E72]">
                  {error}
                </td>
              </tr>
            ) : !data || data.items.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-12 text-center text-[#787D74]">
                  <EmptyState title="No SKUs Found" description="Adjust your filters to view catalog items." />
                </td>
              </tr>
            ) : (
              data.items.map((prod) => {
                const prio = PRIORITY_BADGES[prod.replenishment_priority] || PRIORITY_BADGES.HEALTHY;
                const PrioIcon = prio.icon;

                return (
                  <tr
                    key={prod.product_id}
                    onClick={() => onSelectSku(prod.product_id)}
                    tabIndex={0}
                    role="button"
                    aria-label={`View dossier for ${prod.product_name}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSku(prod.product_id);
                      }
                    }}
                    className="hover:bg-[#F7F6F0]/80 cursor-pointer transition-colors group focus:outline-hidden focus:bg-[#F7F6F0]"
                  >
                    {/* SKU Name */}
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#333831] group-hover:text-[#526044] transition-colors">
                        {prod.product_name}
                      </div>
                      <span className="font-mono text-[10px] text-[#787D74]">
                        ID: #{prod.product_id}
                      </span>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-3 text-[#526044] font-medium">{prod.sport_category}</td>

                    {/* Brand */}
                    <td className="py-3 px-3 text-[#787D74]">{prod.brand}</td>

                    {/* Stock */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className={`font-semibold tabular-nums ${
                          prod.is_low_stock ? 'text-[#C88E72]' : 'text-[#333831]'
                        }`}
                      >
                        {formatNumber(prod.current_stock)}
                      </span>
                      {prod.is_low_stock && (
                        <p className="text-[9px] text-[#C88E72] font-medium">Low Stock</p>
                      )}
                    </td>

                    {/* Reorder Point */}
                    <td className="py-3 px-3 text-right text-[#787D74] tabular-nums">
                      {prod.reorder_level}
                    </td>

                    {/* Replenish */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className={`tabular-nums ${
                          prod.required_replenishment_units > 0
                            ? 'font-bold text-[#526044]'
                            : 'text-[#787D74]'
                        }`}
                      >
                        {prod.required_replenishment_units > 0
                          ? `+${prod.required_replenishment_units}`
                          : '—'}
                      </span>
                    </td>

                    {/* SVI */}
                    <td className="py-3 px-3 text-right font-mono text-[11px] text-[#787D74]">
                      {prod.stockout_vulnerability_index.toFixed(3)}
                    </td>

                    {/* Priority */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${prio.badge}`}
                      >
                        <PrioIcon className="w-3 h-3" />
                        {prio.label}
                      </span>
                    </td>

                    {/* ABC */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          ABC_BADGES[prod.abc_classification] || ABC_BADGES.C
                        }`}
                      >
                        {prod.abc_classification}
                      </span>
                    </td>

                    {/* Demand Tier */}
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F7F6F0] text-[#787D74] border border-[#E2DDD2]">
                        {prod.demand_tier}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSku(prod.product_id);
                        }}
                        aria-label={`View dossier for ${prod.product_name}`}
                        className="p-1.5 rounded-md hover:bg-[#E8EDE4] text-[#787D74] hover:text-[#526044] transition-colors"
                        title="View SKU Dossier"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {data && (data.total_pages ?? 1) > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 mt-4 border-t border-[#EDE8DF] text-xs text-[#787D74]">
          <div>
            Showing Page <span className="font-semibold text-[#333831]">{data.page ?? 1}</span> of{' '}
            <span className="font-semibold text-[#333831]">{data.total_pages ?? 1}</span> (
            {formatNumber(data.total_count)} total SKUs)
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-[#F7F6F0] disabled:opacity-40 text-[#787D74] hover:text-[#333831] rounded-lg border border-[#E2DDD2] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="px-3 py-1 font-semibold text-[#333831] bg-[#F7F6F0] border border-[#EAE6DC] rounded-lg">
              {page} / {data.total_pages ?? 1}
            </span>

            <button
              onClick={() => setPage((p) => Math.min(data.total_pages ?? 1, p + 1))}
              disabled={page >= (data.total_pages ?? 1) || loading}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-[#F7F6F0] disabled:opacity-40 text-[#787D74] hover:text-[#333831] rounded-lg border border-[#E2DDD2] transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
