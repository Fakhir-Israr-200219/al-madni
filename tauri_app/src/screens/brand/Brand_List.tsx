import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  fetchBrands,
  deleteBrand,
  searchBrandById,
  clearSearchedBrand,
} from "../../app/Slices/brandSlice";
import { fetchCompanies } from "../../app/Slices/companySlice";
import {
  FaSearch,
  FaColumns,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaTrash,
  FaEdit,
  FaPlus,
  FaTimes,
  FaBuilding,
  FaHashtag,
  FaDownload,
} from "react-icons/fa";

interface ColumnVisibility {
  id: boolean;
  name: boolean;
  company: boolean;
  status: boolean;
  actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  id: true,
  name: true,
  company: true,
  status: true,
  actions: true,
};

const Brand_List = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Redux States
  const { brands, searchedBrand, loading } = useSelector(
    (state: RootState) => state.brand
  );
  const { companies } = useSelector((state: RootState) => state.company);

  // Local States
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [searchId, setSearchId] = useState<string>("");
  const [showColumns, setShowColumns] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  // Column Visibility State with localStorage Persistence
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const saved = localStorage.getItem("brand_list_columns");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved columns", e);
      }
    }
    return DEFAULT_COLUMNS;
  });

  // Save Column Visibility to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("brand_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  useEffect(() => {
    dispatch(fetchBrands());
    dispatch(fetchCompanies());
  }, [dispatch]);

  // OPTIMIZATION 1: Map Companies for O(1) Instant Lookup
  const companyMap = useMemo(() => {
    const map = new Map<number, string>();
    companies.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [companies]);

  // Helper to get company name safely
  const getCompanyName = useCallback(
    (compId: number) => companyMap.get(compId) || `Company #${compId}`,
    [companyMap]
  );

  // OPTIMIZATION 2: Reset pagination when filters change
  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  const handleStatusChange = (val: "all" | "active" | "inactive") => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  // Handle Delete
  const handleDelete = useCallback(
    (id: number) => {
      if (window.confirm("Are you sure you want to delete this brand?")) {
        dispatch(deleteBrand(id));
      }
    },
    [dispatch]
  );

  // Handle Search by ID
  const handleSearchById = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    dispatch(searchBrandById(parseInt(searchId.trim())));
    setCurrentPage(1);
  };

  // Filtered & Search Data Logic
  const filteredBrands = useMemo(() => {
    if (searchedBrand) return [searchedBrand];

    const query = search.toLowerCase().trim();

    return brands.filter((b) => {
      const matchesSearch =
        !query ||
        b.name.toLowerCase().includes(query) ||
        (b.description && b.description.toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
            ? b.is_active
            : !b.is_active;

      return matchesSearch && matchesStatus;
    });
  }, [brands, searchedBrand, search, statusFilter]);

  // Client-side Pagination Logic
  const totalPages = Math.ceil(filteredBrands.length / perPage) || 1;
  const paginatedBrands = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredBrands.slice(start, start + perPage);
  }, [filteredBrands, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // OPTIMIZATION 3: Blob-based CSV Exporter (Safe & Fast)
  const handleExportCSV = useCallback(() => {
    if (filteredBrands.length === 0) {
      alert("No data available to export");
      return;
    }

    const headers = ["ID", "Brand Name", "Description", "Company ID", "Status"];
    const rows = filteredBrands.map((b) => [
      b.id,
      `"${b.name.replace(/"/g, '""')}"`,
      `"${(b.description || "").replace(/"/g, '""')}"`,
      b.company_id,
      b.is_active ? "Active" : "Inactive",
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `brands_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredBrands]);

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* 1. COMPACT HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
            Brand Directory
          </h1>
          <p className="text-xs text-gray-400">
            Manage product brands, search records, and associated companies.
          </p>
        </div>

        <button
          onClick={() => navigate("/brand_create")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Brand
        </button>
      </div>

      {/* 2. FILTER CARD */}
      <div className="bg-white rounded-xl p-3 shadow-xs border border-gray-100 space-y-3 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
          {/* Field 1: Name Search */}
          <div className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              Brand Name:
            </label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. Nike, Adidas..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          {/* Field 2: Direct ID Search */}
          <form onSubmit={handleSearchById} className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              Brand ID:
            </label>
            <div className="relative w-full">
              <FaHashtag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="number"
                placeholder="e.g. 101"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
            </div>
          </form>

          {/* Field 3: Status Filter Dropdown */}
          <div className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              Status:
            </label>
            <select
              value={statusFilter}
              onChange={(e) =>
                handleStatusChange(e.target.value as "all" | "active" | "inactive")
              }
              className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 font-medium outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
        </div>

        {/* BOTTOM ACTIONS TOOLBAR */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
          <span className="text-[11px] text-gray-400 font-medium hidden sm:inline">
            Quick filter actions
          </span>

          <div className="flex items-center gap-2 ml-auto">
            {/* Reset All Button */}
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSearchId("");
                setStatusFilter("all");
                setCurrentPage(1);
                if (searchedBrand) {
                  dispatch(clearSearchedBrand());
                }
              }}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <FaTimes className="text-[10px]" /> Reset All
            </button>

            {/* Clear ID Result */}
            {searchedBrand && (
              <button
                type="button"
                onClick={() => {
                  dispatch(clearSearchedBrand());
                  setSearchId("");
                }}
                className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <FaTimes className="text-[10px]" /> Clear ID Result
              </button>
            )}

            {/* Find by ID */}
            <button
              type="button"
              onClick={handleSearchById}
              className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
            >
              Find by ID
            </button>
          </div>
        </div>
      </div>

      {/* 3. DATA GRID CONTAINER */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden w-full">
        {/* TOP STATUS BAR */}
        <div className="px-4 py-2 bg-gray-50/60 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-gray-800">{paginatedBrands.length}</strong> of{" "}
              <strong className="text-gray-800">{filteredBrands.length}</strong> entries
            </span>
            {loading && (
              <span className="text-orange-600 font-medium text-[11px] animate-pulse">
                Updating...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Export CSV Button */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Export current list to CSV"
            >
              <FaDownload className="text-[10px] text-gray-500" /> Export
            </button>

            {/* Toggle Columns Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white text-xs font-semibold hover:bg-gray-50 transition-all shadow-2xs cursor-pointer"
              >
                <FaColumns className="text-[10px]" /> Columns{" "}
                <FaChevronDown className="text-[8px] opacity-60" />
              </button>

              {showColumns && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowColumns(false)}
                  />
                  <div className="absolute right-0 top-8 z-20 bg-white rounded-xl shadow-lg border border-gray-100 p-2 w-44 space-y-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-2 py-0.5">
                      Toggle Columns
                    </p>
                    {Object.keys(visibleColumns).map((col) => (
                      <label
                        key={col}
                        className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-gray-50 text-xs text-gray-700 cursor-pointer capitalize font-medium"
                      >
                        {col}
                        <input
                          type="checkbox"
                          checked={
                            visibleColumns[col as keyof ColumnVisibility]
                          }
                          onChange={() =>
                            toggleColumn(col as keyof ColumnVisibility)
                          }
                          className="w-3.5 h-3.5 rounded accent-orange-600 cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* GRID TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-gray-50/40 border-b border-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className="px-4 py-2.5">ID</th>}
                {visibleColumns.name && <th className="px-4 py-2.5">Brand Name</th>}
                {visibleColumns.company && <th className="px-4 py-2.5">Associated Company</th>}
                {visibleColumns.status && <th className="px-4 py-2.5">Status</th>}
                {visibleColumns.actions && <th className="px-4 py-2.5 text-right">Actions</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {paginatedBrands.map((brand) => (
                <tr
                  key={brand.id}
                  className="hover:bg-orange-50/20 transition-colors group"
                >
                  {/* ID */}
                  {visibleColumns.id && (
                    <td className="px-4 py-2.5 font-mono font-semibold text-gray-500">
                      #{brand.id}
                    </td>
                  )}

                  {/* BRAND NAME */}
                  {visibleColumns.name && (
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-gray-900 text-xs">
                        {brand.name}
                      </div>
                      {brand.description && (
                        <div className="text-gray-400 text-[10px] truncate max-w-xs">
                          {brand.description}
                        </div>
                      )}
                    </td>
                  )}

                  {/* COMPANY */}
                  {visibleColumns.company && (
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium text-[11px]">
                        <FaBuilding className="text-gray-400 text-[9px]" />
                        {getCompanyName(brand.company_id)}
                      </span>
                    </td>
                  )}

                  {/* STATUS */}
                  {visibleColumns.status && (
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                          brand.is_active
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-red-50 text-red-600 border border-red-200"
                        }`}
                      >
                        <span
                          className={`w-1 h-1 rounded-full mr-1 ${
                            brand.is_active ? "bg-emerald-500" : "bg-red-500"
                          }`}
                        />
                        {brand.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  )}

                  {/* ACTIONS */}
                  {visibleColumns.actions && (
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/brand_create/${brand.id}`)}
                          className="p-1.5 rounded text-gray-500 hover:text-orange-600 hover:bg-orange-50 transition-all cursor-pointer"
                          title="Edit Brand"
                        >
                          <FaEdit className="text-xs" />
                        </button>
                        <button
                          onClick={() => handleDelete(brand.id)}
                          className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                          title="Delete Brand"
                        >
                          <FaTrash className="text-xs" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {/* EMPTY STATE */}
              {paginatedBrands.length === 0 && !loading && (
                <tr>
                  <td
                    colSpan={Object.values(visibleColumns).filter(Boolean).length}
                    className="text-center py-10 text-gray-400"
                  >
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">🔍</div>
                      <p className="font-semibold text-gray-700 text-xs">No brands found</p>
                      <p className="text-[11px]">
                        Try adjusting your search terms or clearing current filters.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 4. FOOTER & PAGINATION */}
        <div className="px-4 py-2.5 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2 bg-gray-50/30">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span>Rows per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 border border-gray-200 rounded bg-white text-xs text-gray-700 font-medium outline-none focus:border-orange-500 cursor-pointer"
            >
              {[10, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-gray-500 mr-1">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronLeft className="text-[10px]" />
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronRight className="text-[10px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Brand_List;