import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
import {
  fetchAllCategories,
  fetchCategoryById,
  clearSelectedCategory,
} from "../../app/Slices/categorySlice";
import { showToast } from "../../app/Slices/toastSlice";
import {
  FaSearch,
  FaColumns,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaEdit,
  FaPlus,
  FaTimes,
  FaHashtag,
  FaDownload,
  FaToggleOn,
  FaToggleOff,
  FaFolder,
} from "react-icons/fa";

interface ColumnVisibility {
  id: boolean;
  name: boolean;
  description: boolean;
  status: boolean;
  actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  id: true,
  name: true,
  description: true,
  status: true,
  actions: true,
};

const CategoryList = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Redux States
  const { categories, selectedCategory, loading } = useSelector(
    (state: RootState) => state.category
  );

  // Local States
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [searchId, setSearchId] = useState<string>("");
  const [showColumns, setShowColumns] = useState<boolean>(false);

  // Column Visibility State with localStorage Persistence
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const saved = localStorage.getItem("category_list_columns");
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
    localStorage.setItem("category_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  useEffect(() => {
    dispatch(fetchAllCategories());
  }, [dispatch]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  const handleSearchById = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchId.trim()) return;
    dispatch(fetchCategoryById(parseInt(searchId.trim())));
    setCurrentPage(1);
  };

  // Filtered Data Logic
  const filteredCategories = useMemo(() => {
    if (selectedCategory) return [selectedCategory];

    const query = search.toLowerCase().trim();
    if (!query) return categories;

    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        (c.description && c.description.toLowerCase().includes(query))
    );
  }, [categories, selectedCategory, search]);

  // Client-side Pagination Logic
  const totalPages = Math.ceil(filteredCategories.length / perPage) || 1;
  const paginatedCategories = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredCategories.slice(start, start + perPage);
  }, [filteredCategories, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Active columns count for grid layout percentage calculation
  const activeColumnsCount = useMemo(() => {
    return Object.values(visibleColumns).filter(Boolean).length || 1;
  }, [visibleColumns]);

  // Dynamic CSS class for equal width
  const getColWidthClass = () => {
    switch (activeColumnsCount) {
      case 5:
        return "w-1/5";
      case 4:
        return "w-1/4";
      case 3:
        return "w-1/3";
      case 2:
        return "w-1/2";
      default:
        return "w-full";
    }
  };

  const colWidthClass = getColWidthClass();

  // CSV Exporter
  const handleExportCSV = useCallback(async () => {
    if (filteredCategories.length === 0) {
      dispatch(
        showToast({ type: "error", message: "No data available to export." })
      );
      return;
    }

    try {
      const headers = ["ID", "Category Name", "Description", "Status"];
      const rows = filteredCategories.map((c) => [
        c.id,
        `"${c.name.replace(/"/g, '""')}"`,
        `"${(c.description || "").replace(/"/g, '""')}"`,
        c.is_active ? "Active" : "Inactive",
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

      const path = await save({
        defaultPath: `categories_export_${new Date().toISOString().slice(0, 10)}.csv`,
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
          message: `${filteredCategories.length} categories exported successfully!`,
        })
      );
    } catch (err) {
      console.error("Export failed:", err);
      dispatch(showToast({ type: "error", message: "Export failed. Please try again." }));
    }
  }, [filteredCategories, dispatch]);

  // ✅ Theme Input Class
  const inputClass = "w-full pl-8 pr-7 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all";

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* 1. HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
            Category Directory
          </h1>
          <p className="text-xs text-text-muted">
            Manage product categories, update statuses, and search records.
          </p>
        </div>

        <button
          onClick={() => navigate("/categories/create")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Category
        </button>
      </div>

      {/* 2. FILTER CARD */}
      <div className="bg-card-bg rounded-xl p-3 shadow-xs border border-border-col space-y-3 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
          {/* Search Field */}
          <div className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-text-muted whitespace-nowrap shrink-0">
              Search:
            </label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="Name or Description..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className={inputClass}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          {/* ID Search Field */}
          <form onSubmit={handleSearchById} className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-text-muted whitespace-nowrap shrink-0">
              Category ID:
            </label>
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
        </div>

        {/* BOTTOM ACTIONS TOOLBAR */}
        <div className="pt-2 border-t border-border-col flex items-center justify-between gap-2">
          <span className="text-[11px] text-text-muted font-medium hidden sm:inline">
            Quick filter actions
          </span>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSearchId("");
                setCurrentPage(1);
                if (selectedCategory) {
                  dispatch(clearSelectedCategory());
                }
              }}
              className="px-3 py-1.5 rounded-lg border border-border-col text-text-muted bg-main-bg hover:bg-gray-200 dark:hover:bg-slate-700 active:bg-gray-300 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <FaTimes className="text-[10px]" /> Reset All
            </button>

            {selectedCategory && (
              <button
                type="button"
                onClick={() => {
                  dispatch(clearSelectedCategory());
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
      </div>

      {/* 3. DATA GRID CONTAINER */}
      <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden w-full">
        <div className="px-4 py-2 bg-main-bg/50 border-b border-border-col flex items-center justify-between text-xs text-text-muted">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-text-main">{paginatedCategories.length}</strong> of{" "}
              <strong className="text-text-main">{filteredCategories.length}</strong> entries
            </span>
            {loading && (
              <span className="text-orange-600 font-medium text-[11px] animate-pulse">
                Loading...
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
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowColumns(false)}
                  />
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

        {/* EQUAL COLUMNS TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="bg-main-bg/50 border-b border-border-col text-text-muted text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className={`px-4 py-2.5 ${colWidthClass}`}>ID</th>}
                {visibleColumns.name && <th className={`px-4 py-2.5 ${colWidthClass}`}>Category Name</th>}
                {visibleColumns.description && <th className={`px-4 py-2.5 ${colWidthClass}`}>Description</th>}
                {visibleColumns.status && <th className={`px-4 py-2.5 ${colWidthClass}`}>Status</th>}
                {visibleColumns.actions && <th className={`px-4 py-2.5 ${colWidthClass} text-right`}>Actions</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-border-col text-xs text-text-main">
              {paginatedCategories.map((category) => (
                <tr
                  key={category.id}
                  className="hover:bg-orange-50/20 dark:hover:bg-slate-700/50 transition-colors group"
                >
                  {/* ID */}
                  {visibleColumns.id && (
                    <td className={`px-4 py-2.5 font-mono font-semibold text-text-muted ${colWidthClass}`}>
                      #{category.id}
                    </td>
                  )}

                  {/* NAME */}
                  {visibleColumns.name && (
                    <td className={`px-4 py-2.5 ${colWidthClass}`}>
                      <div className="font-semibold text-text-main text-xs flex items-center gap-1.5 truncate">
                        <FaFolder className="text-orange-500 text-xs shrink-0" />
                        <span className="truncate">{category.name}</span>
                      </div>
                    </td>
                  )}

                  {/* DESCRIPTION */}
                  {visibleColumns.description && (
                    <td className={`px-4 py-2.5 text-text-muted truncate ${colWidthClass}`} title={category.description || ""}>
                      {category.description || "No description provided"}
                    </td>
                  )}

                  {/* STATUS */}
                  {visibleColumns.status && (
                    <td className={`px-4 py-2.5 ${colWidthClass}`}>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium text-[11px] ${category.is_active
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50"
                            : "bg-gray-100 text-gray-600 border border-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                          }`}
                      >
                        {category.is_active ? (
                          <FaToggleOn className="text-emerald-500 dark:text-emerald-400 text-xs shrink-0" />
                        ) : (
                          <FaToggleOff className="text-gray-400 dark:text-slate-500 text-xs shrink-0" />
                        )}
                        {category.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  )}

                  {/* ACTIONS */}
                  {visibleColumns.actions && (
                    <td className={`px-4 py-2.5 text-right ${colWidthClass}`}>
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => navigate(`/categories/edit/${category.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 text-[11px] font-semibold transition-all cursor-pointer dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/40"
                          title="Edit Category"
                        >
                          <FaEdit className="text-xs" /> Update
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {/* EMPTY STATE */}
              {paginatedCategories.length === 0 && !loading && (
                <tr>
                  <td
                    colSpan={activeColumnsCount}
                    className="text-center py-10 text-text-muted"
                  >
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">🔍</div>
                      <p className="font-semibold text-text-main text-xs">
                        No categories found
                      </p>
                      <p className="text-[11px]">
                        Try adjusting your search query or clear filters.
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

export default CategoryList;