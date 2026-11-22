'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  RotateCcw,
  Eye,
  MapPin,
  Clock,
} from 'lucide-react';
import type { CustomerListItem, CustomerListResponse } from '@/types/api';
import { fetchCustomerList, CustomerListQueryParams } from '@/lib/api/customers';
import { formatCurrency } from '@/lib/utils/formatting';
import SectionHeader from '@/components/ui/SectionHeader';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import CustomerDetailModal from './CustomerDetailModal';

const CITIES = [
  'All Cities',
  'Bengaluru',
  'Kolkata',
  'Hyderabad',
  'Chennai',
  'Nagpur',
  'Mumbai',
  'Pune',
  'Delhi',
  'Jaipur',
  'Ahmedabad',
];

const VALUE_TIERS = [
  { label: 'All Spend Tiers', value: '' },
  { label: 'VIP (Top 20% ≥ ₹32,762)', value: 'VIP' },
  { label: 'Mid-Tier (Next 50%)', value: 'Mid-Tier' },
  { label: 'Core (Lower 30% < ₹8,589)', value: 'Core' },
];

const SEGMENTS = ['All Segments', 'Regular', 'New', 'Occasional', 'Premium'];

const PROFILES = ['All Profiles', 'Mature', 'Adult', 'Young Adult'];

const CATEGORIES = [
  'All Categories',
  'Yoga',
  'Running',
  'Camping',
  'Cricket',
  'Skating',
  'Fitness',
  'Hiking',
  'Table Tennis',
  'Badminton',
  'Swimming',
  'Boxing',
  'Football',
  'Basketball',
  'Cycling',
  'Tennis',
];

const SORT_OPTIONS: {
  label: string;
  value: 'spend' | 'quantity' | 'order_date' | 'recency' | 'customer_id';
}[] = [
  { label: 'Total Spend', value: 'spend' },
  { label: 'Basket Quantity', value: 'quantity' },
  { label: 'Order Date', value: 'order_date' },
  { label: 'Recency (Days)', value: 'recency' },
  { label: 'Customer ID', value: 'customer_id' },
];

const TIER_BADGES: Record<string, string> = {
  VIP: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'Mid-Tier': 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  Core: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

const SEGMENT_BADGES: Record<string, string> = {
  Regular: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  New: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Occasional: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  Premium: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

export default function CustomerExplorerTable() {
  const [data, setData] = useState<CustomerListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & State
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedValueTier, setSelectedValueTier] = useState('');
  const [selectedSegment, setSelectedSegment] = useState('');
  const [selectedProfile, setSelectedProfile] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState<'spend' | 'quantity' | 'order_date' | 'recency' | 'customer_id'>('spend');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Selected customer for modal
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: CustomerListQueryParams = {
        page,
        page_size: pageSize,
        search: search.trim() || undefined,
        city: selectedCity && selectedCity !== 'All Cities' ? selectedCity : undefined,
        value_tier: selectedValueTier || undefined,
        segment: selectedSegment && selectedSegment !== 'All Segments' ? selectedSegment : undefined,
        profile: selectedProfile && selectedProfile !== 'All Profiles' ? selectedProfile : undefined,
        category: selectedCategory && selectedCategory !== 'All Categories' ? selectedCategory : undefined,
        sort_by: sortBy,
        sort_dir: sortDir,
      };

      const res = await fetchCustomerList(params);
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load customer list');
    } finally {
      setLoading(false);
    }
  }, [
    page,
    search,
    selectedCity,
    selectedValueTier,
    selectedSegment,
    selectedProfile,
    selectedCategory,
    sortBy,
    sortDir,
  ]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCity('');
    setSelectedValueTier('');
    setSelectedSegment('');
    setSelectedProfile('');
    setSelectedCategory('');
    setSortBy('spend');
    setSortDir('desc');
    setPage(1);
  };

  const handleSortToggle = (field: 'spend' | 'quantity' | 'order_date' | 'recency' | 'customer_id') => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
      <SectionHeader
        title="Master Customer Intelligence Explorer"
        action={
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">
              Showing {data?.items.length || 0} of {data?.total_count || 750} accounts
            </span>
          </div>
        }
      />
      <p className="text-xs text-slate-400 -mt-2 mb-4">
        Server-paginated data grid of all 750 registered accounts with multi-dimensional filtering, sorting, and drill-down
      </p>

      {/* Search & Filter Toolbar */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by customer name, ID, or city..."
              aria-label="Search customers by name, ID, or city"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Reset Button */}
          {(search ||
            selectedCity ||
            selectedValueTier ||
            selectedSegment ||
            selectedProfile ||
            selectedCategory) && (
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
          {/* City Filter */}
          <select
            value={selectedCity}
            aria-label="Filter by City"
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Value Tier Filter */}
          <select
            value={selectedValueTier}
            aria-label="Filter by Value Tier"
            onChange={(e) => {
              setSelectedValueTier(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {VALUE_TIERS.map((t) => (
              <option key={t.label} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          {/* Catalog Segment Filter */}
          <select
            value={selectedSegment}
            aria-label="Filter by Customer Segment"
            onChange={(e) => {
              setSelectedSegment(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {SEGMENTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* Profile Filter */}
          <select
            value={selectedProfile}
            aria-label="Filter by Profile"
            onChange={(e) => {
              setSelectedProfile(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {PROFILES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Sport Category Filter */}
          <select
            value={selectedCategory}
            aria-label="Filter by Sport Category"
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Sort By Dropdown */}
          <select
            value={sortBy}
            aria-label="Sort customer records"
            onChange={(e) => {
              setSortBy(
                e.target.value as 'spend' | 'quantity' | 'order_date' | 'recency' | 'customer_id'
              );
              setPage(1);
            }}
            className="bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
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
                onClick={() => handleSortToggle('customer_id')}
                className="py-3 px-3 cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center gap-1">
                  <span>Customer ID / Name</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th className="py-3 px-3">City</th>
              <th className="py-3 px-3">Spend Tier</th>
              <th className="py-3 px-3">Segment</th>
              <th className="py-3 px-3">Profile</th>
              <th
                onClick={() => handleSortToggle('order_date')}
                className="py-3 px-3 cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center gap-1">
                  <span>Order Date & Recency</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th
                onClick={() => handleSortToggle('quantity')}
                className="py-3 px-3 text-right cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>Units</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th
                onClick={() => handleSortToggle('spend')}
                className="py-3 px-3 text-right cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>Gross Spend</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th className="py-3 px-3">Product Purchased</th>
              <th className="py-3 px-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 bg-slate-900/30">
            {loading ? (
              <tr>
                <td colSpan={10} className="py-8 text-center px-4">
                  <LoadingSkeleton rows={4} />
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={10} className="py-8 text-center text-rose-400">
                  {error}
                </td>
              </tr>
            ) : !data || data.items.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-slate-400">
                  <EmptyState message="No matching customer records found. Adjust your search terms or relax the filters to see customer records." />
                </td>
              </tr>
            ) : (
              data.items.map((c) => {
                const tierClass = c.value_tier.includes('VIP')
                  ? TIER_BADGES['VIP']
                  : c.value_tier.includes('Mid')
                  ? TIER_BADGES['Mid-Tier']
                  : TIER_BADGES['Core'];

                return (
                  <tr
                    key={c.customer_id}
                    onClick={() => setSelectedCustomerId(c.customer_id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedCustomerId(c.customer_id);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`View dossier for ${c.customer_name}`}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors group focus:outline-none focus:bg-slate-800/70 focus:ring-1 focus:ring-blue-500/50"
                  >
                    {/* Customer */}
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-200 group-hover:text-blue-400 transition-colors">
                        {c.customer_name}
                      </div>
                      <span className="font-mono text-[10px] text-slate-500">
                        ID: {c.customer_id}
                      </span>
                    </td>

                    {/* City */}
                    <td className="py-2.5 px-3 text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        {c.city}
                      </span>
                    </td>

                    {/* Spend Tier */}
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${tierClass}`}
                      >
                        {c.value_tier.split(' ')[0]}
                      </span>
                    </td>

                    {/* Segment */}
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                          SEGMENT_BADGES[c.customer_segment] || 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {c.customer_segment}
                      </span>
                    </td>

                    {/* Profile */}
                    <td className="py-2.5 px-3 text-slate-300">{c.customer_profile}</td>

                    {/* Order Date & Recency */}
                    <td className="py-2.5 px-3">
                      <div className="text-slate-200">{c.order_date}</div>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {c.days_since_order}d ago ({c.recency_cohort})
                      </span>
                    </td>

                    {/* Units */}
                    <td className="py-2.5 px-3 text-right font-medium text-slate-200">
                      {c.quantity}
                    </td>

                    {/* Gross Spend */}
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-400">
                      {formatCurrency(c.order_amount)}
                    </td>

                    {/* Product */}
                    <td className="py-2.5 px-3 max-w-xs">
                      <div className="truncate text-slate-200 font-medium">
                        {c.product_name}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {c.sport_category} • {c.brand}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCustomerId(c.customer_id);
                        }}
                        className="p-1 rounded bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition-colors"
                        title="View Customer Dossier"
                        aria-label={`View dossier for ${c.customer_name}`}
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
      {data && data.total_pages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-400">
          <div>
            Showing Page <span className="font-semibold text-slate-200">{data.page}</span> of{' '}
            <span className="font-semibold text-slate-200">{data.total_pages}</span> (
            {data.total_count} total records)
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-200 rounded-lg border border-slate-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="px-2 py-1 font-mono text-slate-300">
              {page} / {data.total_pages}
            </span>

            <button
              onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
              disabled={page === data.total_pages || loading}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-200 rounded-lg border border-slate-700 transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Embedded Customer Detail Modal */}
      <CustomerDetailModal
        customerId={selectedCustomerId}
        onClose={() => setSelectedCustomerId(null)}
      />
    </div>
  );
}
