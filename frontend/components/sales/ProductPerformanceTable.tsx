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
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#EDE8DF]">
        <SectionHeader 
          title="Product Performance Explorer" 
          description="Interactive catalog ranking across revenue, volume, and customer order frequency" 
        />

        {/* Sort by Metric Pills */}
        <div className="flex items-center gap-1.5 bg-[#F7F6F0] p-1 rounded-lg border border-[#EAE6DC] self-start md:self-auto">
          <span className="text-[11px] text-[#787D74] font-medium px-2 flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3 text-[#7E8F6A]" /> Sort:
          </span>
          <button
            onClick={() => handleSortChange('revenue')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
              sortBy === 'revenue' 
                ? 'bg-[#526044] text-white shadow-xs' 
                : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
            }`}
          >
            Revenue
          </button>
          <button
            onClick={() => handleSortChange('quantity')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
              sortBy === 'quantity' 
                ? 'bg-[#526044] text-white shadow-xs' 
                : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
            }`}
          >
            Quantity
          </button>
          <button
            onClick={() => handleSortChange('orders')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
              sortBy === 'orders' 
                ? 'bg-[#526044] text-white shadow-xs' 
                : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
            }`}
          >
            Orders
          </button>
        </div>
      </div>

      {/* Search and Filters Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 my-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#787D74]" />
          <input
            type="text"
            placeholder="Search by SKU name or specification…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg text-sm text-[#333831] placeholder-[#787D74] focus:outline-hidden focus:border-[#7E8F6A] focus:ring-1 focus:ring-[#7E8F6A] transition-colors"
          />
        </div>

        <div className="flex gap-2.5">
          <div className="relative">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="appearance-none pl-3.5 pr-8 py-2 bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg text-xs font-medium text-[#333831] focus:outline-hidden focus:border-[#7E8F6A] cursor-pointer"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-white text-[#333831]">
                  {c}
                </option>
              ))}
            </select>
            <Filter className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[#787D74] pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setCurrentPage(1);
              }}
              className="appearance-none pl-3.5 pr-8 py-2 bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg text-xs font-medium text-[#333831] focus:outline-hidden focus:border-[#7E8F6A] cursor-pointer"
            >
              {BRANDS.map((b) => (
                <option key={b} value={b} className="bg-white text-[#333831]">
                  {b}
                </option>
              ))}
            </select>
            <Filter className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[#787D74] pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Table Content */}
      {loading ? (
        <LoadingSkeleton rows={10} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No Products Match Filter"
          description="Adjust your search term, sport category, or brand filter to view matching catalog records."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD2] bg-[#FAF8F5]">
                <th className="text-left py-3 px-3.5 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider w-12">
                  #
                </th>
                <th className="text-left py-3 px-3.5 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
                  Product Details
                </th>
                <th className="text-left py-3 px-3.5 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider hidden md:table-cell">
                  Category
                </th>
                <th className="text-left py-3 px-3.5 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider hidden lg:table-cell">
                  Brand
                </th>
                <th className="text-right py-3 px-3.5 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
                  Gross Revenue
                </th>
                <th className="text-right py-3 px-3.5 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
                  Units Sold
                </th>
                <th className="text-right py-3 px-3.5 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider hidden sm:table-cell">
                  Orders
                </th>
                <th className="text-right py-3 px-3.5 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider hidden sm:table-cell">
                  AOV
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE8DF]">
              {paginatedProducts.map((p, idx) => {
                const rank = (currentPage - 1) * pageSize + idx + 1;
                const aov = p.orders_count > 0 ? p.gross_revenue / p.orders_count : 0;
                return (
                  <tr
                    key={p.product_id}
                    className="hover:bg-[#F7F6F0]/80 transition-colors group"
                  >
                    <td className="py-3 px-3.5 text-xs text-[#787D74] font-medium">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-semibold ${
                        rank <= 3 ? 'bg-[#E8EDE4] text-[#526044] border border-[#CAD8C5]' : 'text-[#787D74]'
                      }`}>
                        {rank}
                      </span>
                    </td>
                    <td className="py-3 px-3.5">
                      <div className="flex flex-col">
                        <span className="text-[#333831] font-semibold group-hover:text-[#526044] transition-colors">
                          {p.product_name}
                        </span>
                        <span className="text-xs text-[#787D74] font-mono mt-0.5">
                          SKU #{p.product_id}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3.5 text-xs text-[#526044] font-medium hidden md:table-cell">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8EDE4] border border-[#CAD8C5]">
                        {p.sport_category}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-xs text-[#787D74] hidden lg:table-cell">
                      {p.brand}
                    </td>
                    <td className="py-3 px-3.5 text-right text-sm font-semibold text-[#333831] tabular-nums">
                      {formatCurrency(p.gross_revenue)}
                    </td>
                    <td className="py-3 px-3.5 text-right text-xs font-semibold text-[#333831] tabular-nums">
                      {formatNumber(p.quantity_sold)}
                    </td>
                    <td className="py-3 px-3.5 text-right text-xs text-[#787D74] hidden sm:table-cell tabular-nums font-medium">
                      {formatNumber(p.orders_count)}
                    </td>
                    <td className="py-3 px-3.5 text-right text-xs text-[#787D74] hidden sm:table-cell tabular-nums font-mono">
                      {formatCurrency(aov)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      {!loading && !error && filteredProducts.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 mt-4 border-t border-[#EDE8DF] text-xs text-[#787D74]">
          <div>
            Showing{' '}
            <span className="font-semibold text-[#333831]">
              {(currentPage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-[#333831]">
              {Math.min(currentPage * pageSize, filteredProducts.length)}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-[#333831]">
              {filteredProducts.length}
            </span>{' '}
            matching products (from 100 catalog SKUs)
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-[#E2DDD2] bg-white text-[#787D74] hover:text-[#333831] hover:bg-[#F7F6F0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 text-xs font-semibold text-[#333831] bg-[#F7F6F0] border border-[#EAE6DC] rounded-lg">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-[#E2DDD2] bg-white text-[#787D74] hover:text-[#333831] hover:bg-[#F7F6F0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
