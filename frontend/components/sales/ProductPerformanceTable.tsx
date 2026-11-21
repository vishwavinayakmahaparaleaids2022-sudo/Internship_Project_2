'use client';

import { useState, useMemo } from 'react';
import { Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight, PackageSearch } from 'lucide-react';
import type { TopProductItem } from '@/types/api';
import { formatCurrency, formatNumber, truncate } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchTopProducts } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import EmptyState from '@/components/ui/EmptyState';

const CATEGORIES = [
  'All Categories',
  'Yoga', 'Running', 'Camping', 'Cricket', 'Skating',
  'Fitness', 'Hiking', 'Table Tennis', 'Badminton', 'Swimming',
  'Boxing', 'Football', 'Basketball', 'Cycling', 'Tennis',
];

const BRANDS = [
  'All Brands',
  'Domyos', 'Decathlon', "B'Twin", 'Quechua', 'WEDZE',
  'Kalenji', 'Nabaiji', 'Artengo', 'Perfly', 'Kipsta',
];

export default function ProductPerformanceTable() {
  const [sortBy, setSortBy] = useState<'revenue' | 'quantity' | 'orders'>('revenue');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [brand, setBrand] = useState('All Brands');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const { data, loading, error, refetch } = useApiData<TopProductItem[]>(() =>
    fetchTopProducts(100, sortBy)
  );

  // Filter products by search term, category, and brand
  const filteredProducts = useMemo(() => {
    if (!data) return [];
    return data.filter((item) => {
      const matchesSearch = item.product_name
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesCategory =
        category === 'All Categories' || item.sport_category === category;
      const matchesBrand =
        brand === 'All Brands' || item.brand === brand;
      return matchesSearch && matchesCategory && matchesBrand;
    });
  }, [data, search, category, brand]);

  // Pagination slice
  const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleSortChange = (newSort: 'revenue' | 'quantity' | 'orders') => {
    setSortBy(newSort);
    setCurrentPage(1);
  };

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <SectionHeader title="Product Performance Explorer" />
          <p className="text-xs text-slate-500">
            Interactive catalog ranking across revenue, volume, and customer order frequency.
          </p>
        </div>

        {/* Sort by Metric Pills */}
        <div className="flex items-center gap-1.5 bg-slate-900/60 p-1 rounded-lg border border-slate-800 self-start md:self-auto">
          <span className="text-[11px] text-slate-400 font-medium px-2 flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3" /> Sort:
          </span>
          <button
            onClick={() => handleSortChange('revenue')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              sortBy === 'revenue' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Revenue
          </button>
          <button
            onClick={() => handleSortChange('quantity')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              sortBy === 'quantity' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Units Sold
          </button>
          <button
            onClick={() => handleSortChange('orders')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              sortBy === 'orders' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Order Count
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 p-3 bg-slate-900/40 rounded-lg border border-slate-800/80">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search product name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-800/80 border border-slate-700/60 rounded-md pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="relative">
          <Filter className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-800/80 border border-slate-700/60 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="bg-slate-900 text-slate-200">
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-800/80 border border-slate-700/60 rounded-md px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
          >
            {BRANDS.map((b) => (
              <option key={b} value={b} className="bg-slate-900 text-slate-200">
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Content */}
      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : paginatedProducts.length === 0 ? (
        <EmptyState
          message="No products match the selected search, category, or brand filters."
          icon={<PackageSearch className="w-8 h-8 text-slate-600 mb-2" />}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-700/60 text-slate-400">
                <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider w-12">Rank</th>
                <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider">Product Name</th>
                <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider hidden md:table-cell">Category</th>
                <th className="text-left py-2.5 px-3 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">Brand</th>
                <th className="text-right py-2.5 px-3 text-xs font-semibold uppercase tracking-wider">Unit Price</th>
                <th className="text-right py-2.5 px-3 text-xs font-semibold uppercase tracking-wider">Orders</th>
                <th className="text-right py-2.5 px-3 text-xs font-semibold uppercase tracking-wider">Units Sold</th>
                <th className="text-right py-2.5 px-3 text-xs font-semibold uppercase tracking-wider">Gross Revenue</th>
              </tr>
            </thead>
            <tbody>
              {paginatedProducts.map((p, idx) => {
                const globalRank = (currentPage - 1) * pageSize + idx + 1;
                return (
                  <tr
                    key={p.product_id}
                    className="border-b border-slate-800/40 hover:bg-slate-700/20 transition-colors"
                  >
                    <td className="py-2.5 px-3 text-slate-500 font-mono text-xs">#{globalRank}</td>
                    <td className="py-2.5 px-3 text-slate-200 font-medium">
                      {truncate(p.product_name, 35)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 hidden md:table-cell">{p.sport_category}</td>
                    <td className="py-2.5 px-3 text-slate-400 hidden lg:table-cell">{p.brand}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300 font-mono">{formatCurrency(p.unit_price)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300 font-semibold">{formatNumber(p.orders_count)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300 font-semibold">{formatNumber(p.quantity_sold)}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-400 font-semibold font-mono">
                      {formatCurrency(p.gross_revenue)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4 mt-2 border-t border-slate-800 text-xs text-slate-400">
            <span>
              Showing {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, filteredProducts.length)} of {filteredProducts.length} filtered items
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700/70 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <span className="px-2 font-mono">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700/70 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors flex items-center gap-1"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
