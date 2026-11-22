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
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
      <SectionHeader
        title="Master Inventory & SKU Explorer"
        action={
          <span className="text-xs text-slate-400">
            Showing {data?.items.length || 0} of {data?.total_count || 750} SKUs
          </span>
        }
      />
      <p className="text-xs text-slate-400 -mt-2">
        Server-paginated data grid of all 750 physical products with multi-attribute filtering, sorting, SVI rankings, and DOI visibility
      </p>

      {/* Toolbar: Search and Reset */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by SKU ID, product name, category, or brand..."
              aria-label="Search master inventory by SKU ID or name"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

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
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg border border-slate-700 transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
          {/* Category */}
          <select
            value={selectedCategory}
            aria-label="Filter by Sport Category"
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Brand */}
          <select
            value={selectedBrand}
            aria-label="Filter by Brand"
            onChange={(e) => {
              setSelectedBrand(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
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
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {SCM_PRIORITIES.map((p) => (
              <option key={p.label} value={p.value}>
                {p.label}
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
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {STOCK_STATUS_OPTIONS.map((s) => (
              <option key={s.label} value={s.value}>
                {s.label}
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
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {DEMAND_TIERS.map((d) => (
              <option key={d.label} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>

          {/* ABC Tier */}
          <select
            value={selectedAbcTier}
            aria-label="Filter by ABC Tier"
            onChange={(e) => {
              setSelectedAbcTier(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {ABC_TIERS.map((a) => (
              <option key={a.label} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-800/70 text-slate-400 border-b border-slate-700/80">
            <tr>
              <th
                onClick={() => handleSortToggle('product_id')}
                className="py-2.5 px-3 cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center gap-1">
                  <span>SKU / Product</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Brand</th>
              <th
                onClick={() => handleSortToggle('stock')}
                className="py-2.5 px-3 text-right cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>Current Stock</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th className="py-2.5 px-3 text-right">Reorder Point</th>
              <th
                onClick={() => handleSortToggle('units')}
                className="py-2.5 px-3 text-right cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>Units Sold</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th className="py-2.5 px-3 text-center">SCM Priority</th>
              <th className="py-2.5 px-3 text-center">ABC Class</th>
              <th
                onClick={() => handleSortToggle('svi')}
                className="py-2.5 px-3 text-right cursor-pointer hover:text-slate-200 transition-colors"
                title="Stockout Vulnerability Index (0.0=safe, 1.0=deficit/stockout)"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>SVI</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th className="py-2.5 px-3 text-right" title="Days of Inventory Supply">
                DOI
              </th>
              <th className="py-2.5 px-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 bg-slate-900/30">
            {loading ? (
              <tr>
                <td colSpan={11} className="py-8 text-center px-4">
                  <LoadingSkeleton rows={5} />
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={11} className="py-8 text-center text-rose-400">
                  {error}
                </td>
              </tr>
            ) : !data || data.items.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-12 text-center text-slate-400">
                  <EmptyState message="No matching inventory products found. Adjust your filters or search terms." />
                </td>
              </tr>
            ) : (
              data.items.map((item) => {
                const isCrit = item.replenishment_priority === 'CRITICAL_EXPEDITE';
                const isReorder = item.replenishment_priority === 'REORDER_STANDARD';
                const isOver = item.replenishment_priority === 'OVERSTOCKED';
                const isHealthy = item.replenishment_priority === 'HEALTHY';

                const priorityBadgeClass = isCrit
                  ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                  : isReorder
                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                  : isHealthy
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : isOver
                  ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                  : 'bg-slate-800 text-slate-300 border-slate-700';

                return (
                  <tr
                    key={item.product_id}
                    onClick={() => onSelectSku(item.product_id)}
                    tabIndex={0}
                    role="button"
                    aria-label={`View dossier for ${item.product_name}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSku(item.product_id);
                      }
                    }}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors group focus:outline-none focus:bg-slate-800/70"
                  >
                    {/* SKU / Name */}
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-200 group-hover:text-blue-400 transition-colors">
                        {item.product_name}
                      </div>
                      <span className="font-mono text-[10px] text-slate-500">
                        SKU: {item.product_id}
                      </span>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3 text-slate-300">{item.sport_category}</td>

                    {/* Brand */}
                    <td className="py-2.5 px-3 text-slate-300">{item.brand}</td>

                    {/* Stock */}
                    <td className="py-2.5 px-3 text-right">
                      <span
                        className={`font-semibold ${
                          item.is_low_stock ? 'text-rose-400' : 'text-slate-200'
                        }`}
                      >
                        {formatNumber(item.current_stock)}
                      </span>
                      {item.is_low_stock && (
                        <span className="block text-[10px] text-rose-400 font-mono">
                          Gap: +{item.stock_gap}
                        </span>
                      )}
                    </td>

                    {/* Reorder Level */}
                    <td className="py-2.5 px-3 text-right text-slate-400">
                      {item.reorder_level}
                    </td>

                    {/* Units Sold */}
                    <td className="py-2.5 px-3 text-right font-medium text-slate-200">
                      {item.total_units_sold}
                    </td>

                    {/* SCM Priority */}
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-medium border ${priorityBadgeClass}`}
                      >
                        {item.replenishment_priority.replace('_', ' ')}
                      </span>
                    </td>

                    {/* ABC Class */}
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          item.abc_classification === 'A'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : item.abc_classification === 'B'
                            ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {item.abc_classification}
                      </span>
                    </td>

                    {/* SVI */}
                    <td className="py-2.5 px-3 text-right font-mono text-[11px]">
                      <span
                        className={
                          item.stockout_vulnerability_index >= 0.5
                            ? 'text-rose-400 font-bold'
                            : item.stockout_vulnerability_index > 0
                            ? 'text-amber-400'
                            : 'text-slate-400'
                        }
                      >
                        {item.stockout_vulnerability_index.toFixed(2)}
                      </span>
                    </td>

                    {/* DOI */}
                    <td className="py-2.5 px-3 text-right text-[11px] text-slate-300">
                      {item.days_of_inventory_supply !== null ? (
                        <span>{item.days_of_inventory_supply.toFixed(0)}d</span>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono">
                          N/A (Zero Demand)
                        </span>
                      )}
                    </td>

                    {/* Action */}
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSku(item.product_id);
                        }}
                        aria-label={`View dossier for ${item.product_name}`}
                        className="p-1 rounded bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition-colors"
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

      {/* Pagination Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-400">
        <div>
          Showing page <span className="font-semibold text-slate-200">{page}</span> of{' '}
          <span className="font-semibold text-slate-200">{totalPages}</span> (
          {data?.total_count || 750} total records)
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            disabled={page <= 1 || loading}
            aria-label="Previous Page"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          <span className="px-2 font-mono text-slate-300">
            {page} / {totalPages}
          </span>

          <button
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={page >= totalPages || loading}
            aria-label="Next Page"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
