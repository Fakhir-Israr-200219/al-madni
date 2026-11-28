import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  fetchBrands,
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
  FaEdit,
  FaPlus,
  FaTimes,
  FaBuilding,
  FaHashtag,
  FaDownload,
  FaFileAlt,
} from "react-icons/fa";
import { showToast } from "../../app/Slices/toastSlice";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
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

  // Local States for Granular Filters
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [nameFilter, setNameFilter] = useState<string>("");
  const [descFilter, setDescFilter] = useState<string>("");
  const [companyNameFilter, setCompanyNameFilter] = useState<string>("");
  const [searchId, setSearchId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [showColumns, setShowColumns] = useState<boolean>(false);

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

  useEffect(() => {
    localStorage.setItem("brand_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  useEffect(() => {
    dispatch(fetchBrands());
    dispatch(fetchCompanies());
  }, [dispatch]);

  // Company Lookup Map
  const companyMap = useMemo(() => {
    const map = new Map<number, string>();
    companies.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [companies]);

  const getCompanyName = useCallback(
    (compId: number, rawCompName?: string | null) => {
      if (rawCompName) return rawCompName;
      return companyMap.get(compId) || `Company #${compId}`;
    },
    [companyMap]
  );

  // Reset page helper
  const handleFilterChange = (setter: (val: any) => void, val: any) => {
    setter(val);
    setCurrentPage(1);
  };

  const handleSearchById = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    dispatch(searchBrandById(parseInt(searchId.trim())));
    setCurrentPage(1);
  };

  // Filtered Data Logic for all fields
  const filteredBrands = useMemo(() => {
    if (searchedBrand) return [searchedBrand];

    const nameQuery = nameFilter.toLowerCase().trim();
    const descQuery = descFilter.toLowerCase().trim();
    const companyQuery = companyNameFilter.toLowerCase().trim();

    return brands.filter((b) => {
      const matchesName = !nameQuery || b.name.toLowerCase().includes(nameQuery);
      const matchesDesc =
        !descQuery || (b.description && b.description.toLowerCase().includes(descQuery));
      const resolvedCompanyName = getCompanyName(b.company_id, b.company_name).toLowerCase();
      const matchesCompany = !companyQuery || resolvedCompanyName.includes(companyQuery);
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
            ? b.is_active
            : !b.is_active;

      return matchesName && matchesDesc && matchesCompany && matchesStatus;
    });
  }, [brands, searchedBrand, nameFilter, descFilter, companyNameFilter, statusFilter, getCompanyName]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredBrands.length / perPage) || 1;
  const paginatedBrands = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredBrands.slice(start, start + perPage);
  }, [filteredBrands, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // CSV Exporter
  const handleExportCSV = useCallback(async () => {
    if (filteredBrands.length === 0) {
      dispatch(showToast({ type: "error", message: "No data available to export." }));
      return;
    }

    try {
      const headers = ["ID", "Brand Name", "Description", "Company Name", "Status"];
      const rows = filteredBrands.map((b) => [
        b.id,
        `"${b.name.replace(/"/g, '""')}"`,
        `"${(b.description || "").replace(/"/g, '""')}"`,
        `"${getCompanyName(b.company_id, b.company_name).replace(/"/g, '""')}"`,
        b.is_active ? "Active" : "Inactive",
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

      const path = await save({
        defaultPath: `brands_export_${new Date().toISOString().slice(0, 10)}.csv`,
        filters: [{ name: "CSV", extensions: ["csv"] }],
      });

      // User ne dialog cancel kar diya
      if (!path) return;

      // BOM add kiya taake Excel mein Urdu/special characters sahi dikhein
      const bytes = new TextEncoder().encode("\uFEFF" + csvContent);
      await writeFile(path, bytes);

      dispatch(
        showToast({
          type: "success",
          message: `${filteredBrands.length} brands exported successfully!`,
        })
      );
    } catch (err) {
      console.error("Export failed:", err);
      dispatch(showToast({ type: "error", message: "Export failed. Please try again." }));
    }
  }, [filteredBrands, getCompanyName, dispatch]);

  const resetAllFilters = () => {
    setNameFilter("");
    setDescFilter("");
    setCompanyNameFilter("");
    setSearchId("");
    setStatusFilter("all");
    setCurrentPage(1);
    if (searchedBrand) {
      dispatch(clearSearchedBrand());
    }
  };

  // ✅ Theme Helper Classes
  const inputClass = "w-full pl-8 pr-7 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all";

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* 1. COMPACT HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
            Brand Directory
          </h1>
          <p className="text-xs text-text-muted">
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

      {/* 2. MULTI-ROW FILTER CARD */}
      <div className="bg-card-bg rounded-xl p-3 shadow-xs border border-border-col space-y-3 w-full">
        {/* ROW 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Brand Name:</label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="e.g. Nike"
                value={nameFilter}
                onChange={(e) => handleFilterChange(setNameFilter, e.target.value)}
                className={inputClass}
              />
              {nameFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setNameFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Description:</label>
            <div className="relative w-full">
              <FaFileAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="e.g. Sports gear"
                value={descFilter}
                onChange={(e) => handleFilterChange(setDescFilter, e.target.value)}
                className={inputClass}
              />
              {descFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setDescFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Company:</label>
            <div className="relative w-full">
              <FaBuilding className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="e.g. Unilever"
                value={companyNameFilter}
                onChange={(e) => handleFilterChange(setCompanyNameFilter, e.target.value)}
                className={inputClass}
              />
              {companyNameFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setCompanyNameFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ROW 2 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full pt-1 border-t border-border-col">
          <form onSubmit={handleSearchById} className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Brand ID:</label>
            <div className="relative w-full">
              <FaHashtag className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="number"
                placeholder="e.g. 101"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className={inputClass}
              />
            </div>
          </form>

          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) =>
                handleFilterChange(setStatusFilter, e.target.value as "all" | "active" | "inactive")
              }
              className="w-full px-2.5 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main font-medium outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <div className="hidden md:block"></div>
        </div>

        {/* ROW 3 */}
        <div className="pt-2 border-t border-border-col flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-3 py-1.5 rounded-lg border border-border-col text-text-muted bg-main-bg hover:bg-gray-200 dark:hover:bg-slate-700 active:bg-gray-300 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <FaTimes className="text-[10px]" /> Reset All
          </button>

          {searchedBrand && (
            <button
              type="button"
              onClick={() => {
                dispatch(clearSearchedBrand());
                setSearchId("");
              }}
              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400"
            >
              <FaTimes className="text-[10px]" /> Clear ID Result
            </button>
          )}

          <button
            type="button"
            onClick={handleSearchById}
            className="px-4 py-1.5 bg-gray-900 dark:bg-slate-700 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 dark:hover:bg-slate-600 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
          >
            Find by ID
          </button>
        </div>
      </div>

      {/* 3. DATA GRID CONTAINER */}
      <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden w-full">
        {/* TOP STATUS BAR */}
        <div className="px-4 py-2 bg-main-bg/50 border-b border-border-col flex items-center justify-between text-xs text-text-muted">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-text-main">{paginatedBrands.length}</strong> of{" "}
              <strong className="text-text-main">{filteredBrands.length}</strong> entries
            </span>
            {loading && (
              <span className="text-orange-600 font-medium text-[11px] animate-pulse">
                Updating...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Export current list to CSV"
            >
              <FaDownload className="text-[10px] text-text-muted" /> Export
            </button>

            <div className="relative">
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-col text-text-main bg-card-bg text-xs font-semibold hover:bg-gray-100 dark:hover:bg-slate-700 transition-all shadow-2xs cursor-pointer"
              >
                <FaColumns className="text-[10px]" /> Columns{" "}
                <FaChevronDown className="text-[8px] opacity-60" />
              </button>

              {showColumns && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowColumns(false)} />
                  <div className="absolute right-0 top-8 z-20 bg-card-bg rounded-xl shadow-lg border border-border-col p-2 w-44 space-y-1">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5">
                      Toggle Columns
                    </p>
                    {Object.keys(visibleColumns).map((col) => (
                      <label
                        key={col}
                        className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 text-xs text-text-main cursor-pointer capitalize font-medium"
                      >
                        {col}
                        <input
                          type="checkbox"
                          checked={visibleColumns[col as keyof ColumnVisibility]}
                          onChange={() => toggleColumn(col as keyof ColumnVisibility)}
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

        {/* EVENLY DISTRIBUTED GRID TABLE */}
        <div className="overflow-x-auto w-full">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="bg-main-bg/50 border-b border-border-col text-text-muted text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className="px-4 py-2.5 w-1/12">ID</th>}
                {visibleColumns.name && <th className="px-4 py-2.5 w-4/12">Brand Name</th>}
                {visibleColumns.company && <th className="px-4 py-2.5 w-3/12">Associated Company</th>}
                {visibleColumns.status && <th className="px-4 py-2.5 w-2/12">Status</th>}
                {visibleColumns.actions && <th className="px-4 py-2.5 w-2/12 text-right">Actions</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-border-col text-xs text-text-main">
              {paginatedBrands.map((brand) => (
                <tr
                  key={brand.id}
                  className="hover:bg-orange-50/20 dark:hover:bg-slate-700/50 transition-colors group"
                >
                  {visibleColumns.id && (
                    <td className="px-4 py-2.5 font-mono font-semibold text-text-muted">
                      #{brand.id}
                    </td>
                  )}

                  {visibleColumns.name && (
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-text-main text-xs truncate">
                        {brand.name}
                      </div>
                      {brand.description && (
                        <div className="text-text-muted text-[10px] truncate">
                          {brand.description}
                        </div>
                      )}
                    </td>
                  )}

                  {visibleColumns.company && (
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-main-bg text-text-main font-medium text-[11px] max-w-full truncate border border-border-col">
                        <FaBuilding className="text-text-muted text-[9px] shrink-0" />
                        <span className="truncate">
                          {getCompanyName(brand.company_id, brand.company_name)}
                        </span>
                      </span>
                    </td>
                  )}

                  {visibleColumns.status && (
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${brand.is_active
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50"
                            : "bg-red-50 text-red-600 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/50"
                          }`}
                      >
                        <span
                          className={`w-1 h-1 rounded-full mr-1 ${brand.is_active ? "bg-emerald-500" : "bg-red-500"
                            }`}
                        />
                        {brand.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  )}

                  {visibleColumns.actions && (
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => navigate(`/brand_create/${brand.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 text-[11px] font-semibold transition-all cursor-pointer dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/40"
                          title="Edit Brand"
                        >
                          <FaEdit className="text-xs" /> Update
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {paginatedBrands.length === 0 && !loading && (
                <tr>
                  <td
                    colSpan={Object.values(visibleColumns).filter(Boolean).length}
                    className="text-center py-10 text-text-muted"
                  >
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">🔍</div>
                      <p className="font-semibold text-text-main text-xs">No brands found</p>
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
        <div className="px-4 py-2.5 border-t border-border-col flex items-center justify-between flex-wrap gap-2 bg-main-bg/30">
          <div className="flex items-center gap-1.5 text-xs text-text-muted">
            <span>Rows per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 border border-border-col rounded bg-card-bg text-xs text-text-main font-medium outline-none focus:border-orange-500 cursor-pointer"
            >
              {[10, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-text-muted mr-1">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-text-main disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronLeft className="text-[10px]" />
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-text-main disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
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