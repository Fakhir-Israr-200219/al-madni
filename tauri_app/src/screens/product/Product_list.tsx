import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  fetchAllProducts,
  fetchProductById,
  clearSelectedProduct,
  ProductFilterDto,
} from "../../app/Slices/productSlice";
import { fetchCompanies } from "../../app/Slices/companySlice";
import { fetchBrands } from "../../app/Slices/brandSlice";
import { fetchAllCategories } from "../../app/Slices/categorySlice";
import MultiSelect from "../../components/MultiSelect";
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
  FaBoxOpen,
  FaTag,
  FaBuilding,
  FaLayerGroup,
  FaToggleOn,
} from "react-icons/fa";
import { convertFileSrc } from '@tauri-apps/api/core';

interface ColumnVisibility {
  id: boolean;
  name: boolean;
  sku: boolean;
  barcode: boolean;
  prices: boolean;
  quantity: boolean;
  relations: boolean;
  status: boolean;
  actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  id: true,
  name: true,
  sku: true,
  barcode: true,
  prices: true,
  quantity: true,
  relations: true,
  status: true,
  actions: true,
};

const Product_List: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Redux State
  const { products, selectedProduct, loading } = useSelector(
    (state: RootState) => state.product
  );
  const { companies } = useSelector((state: RootState) => state.company);
  const { brands } = useSelector((state: RootState) => state.brand);
  const { categories } = useSelector((state: RootState) => state.category);

  // Local States
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [searchId, setSearchId] = useState<string>("");
  const [showColumns, setShowColumns] = useState<boolean>(false);
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);

  // Filter States
  const [filterCompanyIds, setFilterCompanyIds] = useState<number[]>([]);
  const [filterBrandIds, setFilterBrandIds] = useState<number[]>([]);
  const [filterCategoryIds, setFilterCategoryIds] = useState<number[]>([]);
  const [filterIsActive, setFilterIsActive] = useState<boolean | null>(null);

  // Column Visibility
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const saved = localStorage.getItem("product_list_columns");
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
    localStorage.setItem("product_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  // Fetch reference data (companies, brands, categories) once on mount
  useEffect(() => {
    dispatch(fetchCompanies());
    dispatch(fetchBrands(undefined));
    dispatch(fetchAllCategories());
  }, [dispatch]);

  /* ---------- Auto-Apply Backend Filters (no Apply button, no delay) ---------- */
  useEffect(() => {
    const filter: ProductFilterDto = {};
    if (filterIsActive !== null) filter.is_active = filterIsActive;
    if (filterCompanyIds.length > 0) filter.company_ids = filterCompanyIds;
    if (filterBrandIds.length > 0) filter.brand_ids = filterBrandIds;
    if (filterCategoryIds.length > 0) filter.category_ids = filterCategoryIds;

    const hasFilters = Object.keys(filter).length > 0;
    dispatch(fetchAllProducts(hasFilters ? filter : undefined));
  }, [dispatch, filterIsActive, filterCompanyIds, filterBrandIds, filterCategoryIds]);

  const resetFilters = useCallback(() => {
    setSearch("");
    setSearchId("");
    setFilterCompanyIds([]);
    setFilterBrandIds([]);
    setFilterCategoryIds([]);
    setFilterIsActive(null);
    setCurrentPage(1);
    dispatch(clearSelectedProduct());
  }, [dispatch]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  // Find a single product by its ID
  const handleSearchById = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    dispatch(fetchProductById(parseInt(searchId.trim())));
    setCurrentPage(1);
  };

  /* ---------- Filtered Data (Client-side text search) ---------- */
  const filteredProducts = useMemo(() => {
    if (selectedProduct) return [selectedProduct];

    const query = search.toLowerCase().trim();
    if (!query) return products;

    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        (p.sku && p.sku.toLowerCase().includes(query)) ||
        (p.barcode && p.barcode.toLowerCase().includes(query)) ||
        (p.category_name && p.category_name.toLowerCase().includes(query)) ||
        (p.brand_name && p.brand_name.toLowerCase().includes(query)) ||
        (p.company_name && p.company_name.toLowerCase().includes(query))
    );
  }, [products, selectedProduct, search]);

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / perPage) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredProducts.slice(start, start + perPage);
  }, [filteredProducts, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Active filter chips
  const activeFilterCount =
    filterCompanyIds.length +
    filterBrandIds.length +
    filterCategoryIds.length +
    (filterIsActive !== null ? 1 : 0);

  // CSV Exporter
  const handleExportCSV = useCallback(() => {
    if (filteredProducts.length === 0) {
      alert("No product data available to export");
      return;
    }

    const headers = [
      "ID", "Name", "SKU", "Barcode", "Cost Price", "Selling Price",
      "Quantity", "Min Stock Alert", "Unit", "Category", "Brand",
      "Company", "Status",
    ];

    const rows = filteredProducts.map((p) => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${(p.sku || "").replace(/"/g, '""')}"`,
      `"${(p.barcode || "").replace(/"/g, '""')}"`,
      p.cost_price, p.selling_price, p.quantity, p.min_stock_alert ?? "",
      `"${(p.unit || "").replace(/"/g, '""')}"`,
      `"${(p.category_name || "N/A").replace(/"/g, '""')}"`,
      `"${(p.brand_name || "N/A").replace(/"/g, '""')}"`,
      `"${(p.company_name || "N/A").replace(/"/g, '""')}"`,
      p.is_active ? "Active" : "Inactive",
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `products_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredProducts]);

  // ✅ Theme Input Class
  const inputClass = "w-full pl-8 pr-7 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all";

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* 1. COMPACT HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
            Product Inventory
          </h1>
          <p className="text-xs text-text-muted">
            Manage stock items, pricing, SKU codes, and brand/category associations.
          </p>
        </div>

        <button
          onClick={() => navigate("/products/create")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Product
        </button>
      </div>

      {/* 2. FILTER CARD */}
      <div className="bg-card-bg rounded-xl p-3 shadow-xs border border-border-col space-y-3 w-full">
        {/* ROW 1: Search, Status, Product ID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Search:</label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="Name, SKU, Barcode, Category..."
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

          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Status:</label>
            <div className="relative w-full">
              <FaToggleOn className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs pointer-events-none" />
              <select
                value={filterIsActive === null ? "" : String(filterIsActive)}
                onChange={(e) => {
                  const val = e.target.value;
                  setFilterIsActive(val === "" ? null : val === "true");
                }}
                className="w-full pl-8 pr-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            </div>
          </div>

          <form onSubmit={handleSearchById} className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Product ID:</label>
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

        {/* More Filters Toggle */}
        <div className="pt-1 flex justify-center border-t border-border-col">
          <button
            type="button"
            onClick={() => setShowMoreFilters(!showMoreFilters)}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-text-muted hover:text-orange-600 transition-all cursor-pointer py-1"
          >
            {showMoreFilters ? "Less Filters" : "More Filters"}
            <FaChevronDown
              className={`text-[10px] transition-transform ${showMoreFilters ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        {/* ROW 2 & 3 — More Filters */}
        {showMoreFilters && (
          <div className="space-y-3 w-full pt-1 border-t border-border-col">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
              <div className="flex flex-col gap-1 w-full">
                <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5">
                  <FaBuilding className="text-text-muted text-[10px]" /> Company:
                </label>
                <select
                  value={filterCompanyIds.length === 1 ? filterCompanyIds[0] : ""}
                  onChange={(e) =>
                    setFilterCompanyIds(e.target.value ? [Number(e.target.value)] : [])
                  }
                  className="w-full px-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 transition-all cursor-pointer"
                >
                  <option value="">{filterCompanyIds.length > 1 ? "Multiple selected" : "All Companies"}</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 w-full">
                <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5">
                  <FaTag className="text-text-muted text-[10px]" /> Brand:
                </label>
                <select
                  value={filterBrandIds.length === 1 ? filterBrandIds[0] : ""}
                  onChange={(e) =>
                    setFilterBrandIds(e.target.value ? [Number(e.target.value)] : [])
                  }
                  className="w-full px-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 transition-all cursor-pointer"
                >
                  <option value="">{filterBrandIds.length > 1 ? "Multiple selected" : "All Brands"}</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 w-full">
                <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5">
                  <FaLayerGroup className="text-text-muted text-[10px]" /> Category:
                </label>
                <select
                  value={filterCategoryIds.length === 1 ? filterCategoryIds[0] : ""}
                  onChange={(e) =>
                    setFilterCategoryIds(e.target.value ? [Number(e.target.value)] : [])
                  }
                  className="w-full px-3 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main outline-none focus:border-orange-500 transition-all cursor-pointer"
                >
                  <option value="">{filterCategoryIds.length > 1 ? "Multiple selected" : "All Categories"}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
              <MultiSelect
                label="Company"
                icon={<FaBuilding className="text-xs" />}
                options={companies.map((c) => ({ id: c.id, name: c.name }))}
                selected={filterCompanyIds}
                onChange={setFilterCompanyIds}
                placeholder="All Companies"
              />
              <MultiSelect
                label="Brand"
                icon={<FaTag className="text-xs" />}
                options={brands.map((b) => ({ id: b.id, name: b.name }))}
                selected={filterBrandIds}
                onChange={setFilterBrandIds}
                placeholder="All Brands"
              />
              <MultiSelect
                label="Category"
                icon={<FaLayerGroup className="text-xs" />}
                options={categories.map((c) => ({ id: c.id, name: c.name }))}
                selected={filterCategoryIds}
                onChange={setFilterCategoryIds}
                placeholder="All Categories"
              />
            </div>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border-col">
            <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Active:</span>
            {filterIsActive !== null && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-medium dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-900/50">
                Status: {filterIsActive ? "Active" : "Inactive"}
                <button onClick={() => setFilterIsActive(null)} className="hover:text-orange-900 dark:hover:text-orange-200 cursor-pointer">
                  <FaTimes className="text-[8px]" />
                </button>
              </span>
            )}
            {filterCompanyIds.map((id) => {
              const comp = companies.find((c) => c.id === id);
              return (
                <span key={`comp-${id}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-medium dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900/50">
                  Co: {comp?.name || id}
                  <button onClick={() => setFilterCompanyIds((prev) => prev.filter((x) => x !== id))} className="hover:text-blue-900 dark:hover:text-blue-200 cursor-pointer">
                    <FaTimes className="text-[8px]" />
                  </button>
                </span>
              );
            })}
            {filterBrandIds.map((id) => {
              const brand = brands.find((b) => b.id === id);
              return (
                <span key={`brand-${id}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-medium dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-900/50">
                  Brand: {brand?.name || id}
                  <button onClick={() => setFilterBrandIds((prev) => prev.filter((x) => x !== id))} className="hover:text-purple-900 dark:hover:text-purple-200 cursor-pointer">
                    <FaTimes className="text-[8px]" />
                  </button>
                </span>
              );
            })}
            {filterCategoryIds.map((id) => {
              const cat = categories.find((c) => c.id === id);
              return (
                <span key={`cat-${id}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50">
                  Cat: {cat?.name || id}
                  <button onClick={() => setFilterCategoryIds((prev) => prev.filter((x) => x !== id))} className="hover:text-emerald-900 dark:hover:text-emerald-200 cursor-pointer">
                    <FaTimes className="text-[8px]" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {/* Action Buttons Row */}
        <div className="pt-2 border-t border-border-col flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-1.5 rounded-lg border border-border-col text-text-muted bg-main-bg hover:bg-gray-200 dark:hover:bg-slate-700 active:bg-gray-300 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <FaTimes className="text-[10px]" /> Reset All
          </button>

          {selectedProduct && (
            <button
              type="button"
              onClick={() => {
                dispatch(clearSelectedProduct());
                setSearchId("");
              }}
              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400"
            >
              <FaTimes className="text-[10px]" /> Clear Selection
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
              Showing <strong className="text-text-main">{paginatedProducts.length}</strong> of{" "}
              <strong className="text-text-main">{filteredProducts.length}</strong> entries
            </span>
            {loading && (
              <span className="text-orange-600 font-medium text-[11px] animate-pulse">Updating...</span>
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

            {/* Toggle Columns */}
            <div className="relative">
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-col text-text-main bg-card-bg text-xs font-semibold hover:bg-gray-100 dark:hover:bg-slate-700 transition-all shadow-2xs cursor-pointer"
              >
                <FaColumns className="text-[10px]" /> Columns <FaChevronDown className="text-[8px] opacity-60" />
              </button>

              {showColumns && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowColumns(false)} />
                  <div className="max-h-64 overflow-y-auto absolute right-0 top-8 z-20 bg-card-bg rounded-xl shadow-lg border border-border-col p-2 w-48 space-y-1">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5">
                      Toggle Columns
                    </p>
                    {(Object.keys(visibleColumns) as (keyof ColumnVisibility)[]).map((col) => (
                      <label
                        key={col}
                        className="flex items-center gap-2 px-2 py-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer text-xs text-text-main capitalize"
                      >
                        <input
                          type="checkbox"
                          checked={visibleColumns[col]}
                          onChange={() => toggleColumn(col)}
                          className="w-3.5 h-3.5 accent-orange-600 rounded cursor-pointer"
                        />
                        {col}
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-main-bg/50 border-b border-border-col text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                {visibleColumns.id && <th className="py-3 px-4 w-16">ID</th>}
                {visibleColumns.name && <th className="py-3 px-4">Product Name</th>}
                {visibleColumns.sku && <th className="py-3 px-4">SKU / Barcode</th>}
                {visibleColumns.prices && <th className="py-3 px-4">Cost / Selling Price</th>}
                {visibleColumns.quantity && <th className="py-3 px-4">Stock</th>}
                {visibleColumns.relations && <th className="py-3 px-4">Category / Brand / Company</th>}
                {visibleColumns.status && <th className="py-3 px-4">Status</th>}
                {visibleColumns.actions && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-col text-xs text-text-main">
              {paginatedProducts.length > 0 ? (
                paginatedProducts.map((p) => {
                  const isLowStock = p.min_stock_alert !== null && p.quantity <= p.min_stock_alert;

                  return (
                    <tr key={p.id} className="hover:bg-gray-100 dark:hover:bg-slate-700/50 transition-colors">
                      {visibleColumns.id && (
                        <td className="py-3 px-4 font-semibold text-text-muted">#{p.id}</td>
                      )}
                      {visibleColumns.name && (
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            {p.image_url && (p.image_url.startsWith('/') || p.image_url.includes(':')) ? (
                              <img
                                src={convertFileSrc(p.image_url)}
                                alt={p.name}
                                className="w-8 h-8 rounded-lg object-cover border border-border-col"
                                onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/50 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                                <FaBoxOpen className="text-xs" />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-text-main leading-tight">{p.name}</p>
                              {p.unit && <p className="text-[10px] text-text-muted">Unit: {p.unit}</p>}
                            </div>
                          </div>
                        </td>
                      )}
                      {visibleColumns.sku && (
                        <td className="py-3 px-4 space-y-0.5">
                          <p className="font-mono text-text-main">{p.sku || "—"}</p>
                          {p.barcode && <p className="text-[10px] text-text-muted font-mono">BC: {p.barcode}</p>}
                        </td>
                      )}
                      {visibleColumns.prices && (
                        <td className="py-3 px-4 space-y-0.5">
                          <p className="font-semibold text-text-main">Rs. {p.selling_price.toLocaleString()}</p>
                          <p className="text-[10px] text-text-muted">Cost: Rs. {p.cost_price.toLocaleString()}</p>
                        </td>
                      )}
                      {visibleColumns.quantity && (
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              isLowStock
                                ? "bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/50"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50"
                            }`}
                          >
                            {p.quantity} {p.unit || "pcs"}
                          </span>
                        </td>
                      )}
                      {visibleColumns.relations && (
                        <td className="py-3 px-4 space-y-1">
                          <div className="flex items-center gap-1 text-[11px] text-text-main">
                            <FaLayerGroup className="text-text-muted text-[10px]" />
                            <span>{p.category_name || "Uncategorized"}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-text-muted">
                            <span><FaTag className="inline mr-0.5" />{p.brand_name || "—"}</span>
                            <span>•</span>
                            <span><FaBuilding className="inline mr-0.5" />{p.company_name || "—"}</span>
                          </div>
                        </td>
                      )}
                      {visibleColumns.status && (
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium ${
                              p.is_active
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50"
                                : "bg-gray-100 text-gray-500 border border-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                            }`}
                          >
                            {p.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      )}
                      {visibleColumns.actions && (
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => navigate(`/products/edit/${p.id}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-col text-text-muted hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 transition-all cursor-pointer text-[11px] font-medium dark:hover:bg-orange-900/20 dark:hover:border-orange-900/50 dark:hover:text-orange-400"
                            title="Update Product"
                          >
                            <FaEdit className="text-[10px]" /> Update
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-text-muted text-xs">
                    No product records found matching your query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION FOOTER */}
        <div className="px-4 py-3 bg-main-bg/30 border-t border-border-col flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-text-muted">
            <span>Rows per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-card-bg border border-border-col rounded-lg px-2 py-1 outline-none text-xs focus:border-orange-500"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-text-main">
            <span>
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-card-bg cursor-pointer"
              >
                <FaChevronLeft className="text-[10px]" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-card-bg cursor-pointer"
              >
                <FaChevronRight className="text-[10px]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Product_List;