import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
import { showToast } from "../../app/Slices/toastSlice";
import {
  fetchCompanies,
  searchCompanyById,
  clearSearchedCompany,
} from "../../app/Slices/companySlice";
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
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
  FaCity,
  FaImage,
} from "react-icons/fa";
import { convertFileSrc } from '@tauri-apps/api/core';

interface ColumnVisibility {
  id: boolean;
  logo: boolean;
  name: boolean;
  phone: boolean;
  email: boolean;
  address: boolean;
  city: boolean;
  status: boolean;
  actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  id: true,
  logo: true,
  name: true,
  phone: true,
  email: true,
  address: true,
  city: true,
  status: true,
  actions: true,
};

const Company_List = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const { companies, searchedCompany, loading } = useSelector(
    (state: RootState) => state.company
  );

  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [nameFilter, setNameFilter] = useState<string>("");
  const [phoneFilter, setPhoneFilter] = useState<string>("");
  const [emailFilter, setEmailFilter] = useState<string>("");
  const [addressFilter, setAddressFilter] = useState<string>("");
  const [cityFilter, setCityFilter] = useState<string>("");
  const [searchId, setSearchId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [showColumns, setShowColumns] = useState<boolean>(false);

  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const saved = localStorage.getItem("company_list_columns");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_COLUMNS, ...parsed };
      } catch (e) {
        console.error("Failed to parse saved columns", e);
      }
    }
    return DEFAULT_COLUMNS;
  });

  useEffect(() => {
    localStorage.setItem("company_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  useEffect(() => {
    dispatch(fetchCompanies());
  }, [dispatch]);

  const handleFilterChange = (setter: (val: any) => void, val: any) => {
    setter(val);
    setCurrentPage(1);
  };

  const handleSearchById = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    dispatch(searchCompanyById(parseInt(searchId.trim())));
    setCurrentPage(1);
  };

  const filteredCompanies = useMemo(() => {
    if (searchedCompany) return [searchedCompany];

    const nameQuery = nameFilter.toLowerCase().trim();
    const phoneQuery = phoneFilter.toLowerCase().trim();
    const emailQuery = emailFilter.toLowerCase().trim();
    const addressQuery = addressFilter.toLowerCase().trim();
    const cityQuery = cityFilter.toLowerCase().trim();

    return companies.filter((c) => {
      const matchesName = !nameQuery || c.name.toLowerCase().includes(nameQuery);
      const matchesPhone = !phoneQuery || (c.phone && c.phone.toLowerCase().includes(phoneQuery));
      const matchesEmail = !emailQuery || (c.email && c.email.toLowerCase().includes(emailQuery));
      const matchesAddress = !addressQuery || (c.address && c.address.toLowerCase().includes(addressQuery));
      const matchesCity = !cityQuery || (c.city && c.city.toLowerCase().includes(cityQuery));
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
            ? c.is_active
            : !c.is_active;

      return matchesName && matchesPhone && matchesEmail && matchesAddress && matchesCity && matchesStatus;
    });
  }, [companies, searchedCompany, nameFilter, phoneFilter, emailFilter, addressFilter, cityFilter, statusFilter]);

  const totalPages = Math.ceil(filteredCompanies.length / perPage) || 1;
  const paginatedCompanies = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredCompanies.slice(start, start + perPage);
  }, [filteredCompanies, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExportCSV = useCallback(async () => {
    if (filteredCompanies.length === 0) {
      dispatch(
        showToast({ type: "error", message: "No data available to export." })
      );
      return;
    }

    try {
      const headers = ["ID", "Company Name", "Phone", "Email", "Address", "City", "Status"];
      const rows = filteredCompanies.map((c) => [
        c.id,
        `"${c.name.replace(/"/g, '""')}"`,
        `"${(c.phone || "").replace(/"/g, '""')}"`,
        `"${(c.email || "").replace(/"/g, '""')}"`,
        `"${(c.address || "").replace(/"/g, '""')}"`,
        `"${(c.city || "").replace(/"/g, '""')}"`,
        c.is_active ? "Active" : "Inactive",
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

      const path = await save({
        defaultPath: `companies_export_${new Date().toISOString().slice(0, 10)}.csv`,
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
          message: `${filteredCompanies.length} companies exported successfully!`,
        })
      );
    } catch (err) {
      console.error("Export failed:", err);
      dispatch(showToast({ type: "error", message: "Export failed. Please try again." }));
    }
  }, [filteredCompanies, dispatch]);

  const resetAllFilters = () => {
    setNameFilter("");
    setPhoneFilter("");
    setEmailFilter("");
    setAddressFilter("");
    setCityFilter("");
    setSearchId("");
    setStatusFilter("all");
    setCurrentPage(1);
    if (searchedCompany) {
      dispatch(clearSearchedCompany());
    }
  };

  // ✅ Theme Input Class
  const inputClass = "w-full pl-8 pr-7 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all";

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* HEADER */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
            Company Directory
          </h1>
          <p className="text-xs text-text-muted">
            Manage companies, search records, and contact details.
          </p>
        </div>
        <button
          onClick={() => navigate("/company/create")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Company
        </button>
      </div>

      {/* FILTERS */}
      <div className="bg-card-bg rounded-xl p-3 shadow-xs border border-border-col space-y-3 w-full">
        {/* Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Company Name:</label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="e.g. Tech Solutions"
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
            <label className="text-[11px] font-semibold text-text-muted">Phone:</label>
            <div className="relative w-full">
              <FaPhoneAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="e.g. +92-300"
                value={phoneFilter}
                onChange={(e) => handleFilterChange(setPhoneFilter, e.target.value)}
                className={inputClass}
              />
              {phoneFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setPhoneFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Email:</label>
            <div className="relative w-full">
              <FaEnvelope className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="e.g. info@company.com"
                value={emailFilter}
                onChange={(e) => handleFilterChange(setEmailFilter, e.target.value)}
                className={inputClass}
              />
              {emailFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setEmailFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full pt-1 border-t border-border-col">
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Address:</label>
            <div className="relative w-full">
              <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="e.g. Street 123"
                value={addressFilter}
                onChange={(e) => handleFilterChange(setAddressFilter, e.target.value)}
                className={inputClass}
              />
              {addressFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setAddressFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">City:</label>
            <div className="relative w-full">
              <FaCity className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="e.g. Lahore"
                value={cityFilter}
                onChange={(e) => handleFilterChange(setCityFilter, e.target.value)}
                className={inputClass}
              />
              {cityFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setCityFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => handleFilterChange(setStatusFilter, e.target.value as "all" | "active" | "inactive")}
              className="w-full px-2.5 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main font-medium outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
        </div>

        {/* Row 3: ID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full pt-1 border-t border-border-col">
          <form onSubmit={handleSearchById} className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Company ID:</label>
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
          <div className="flex flex-col gap-1 w-full justify-end" />
          <div className="flex flex-col gap-1 w-full justify-end" />
        </div>

        {/* Row 4: Actions */}
        <div className="pt-2 border-t border-border-col flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-3 py-1.5 rounded-lg border border-border-col text-text-muted bg-main-bg hover:bg-gray-200 dark:hover:bg-slate-700 active:bg-gray-300 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <FaTimes className="text-[10px]" /> Reset All
          </button>
          {searchedCompany && (
            <button
              type="button"
              onClick={() => {
                dispatch(clearSearchedCompany());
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

      {/* DATA GRID */}
      <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden w-full">
        {/* Status Bar */}
        <div className="px-4 py-2 bg-main-bg/50 border-b border-border-col flex items-center justify-between text-xs text-text-muted">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-text-main">{paginatedCompanies.length}</strong> of <strong className="text-text-main">{filteredCompanies.length}</strong> entries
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
                  <div className="absolute right-0 top-8 z-20 bg-card-bg rounded-xl shadow-lg border border-border-col p-2 w-48 space-y-1 max-h-64 overflow-y-auto">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 sticky top-0 bg-card-bg z-10">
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

        {/* Table */}
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left min-w-[1000px]">
            <thead>
              <tr className="bg-main-bg/50 border-b border-border-col text-text-muted text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className="px-4 py-2.5 whitespace-nowrap">ID</th>}
                {visibleColumns.logo && <th className="px-4 py-2.5 whitespace-nowrap">Logo</th>}
                {visibleColumns.name && <th className="px-4 py-2.5 whitespace-nowrap min-w-[120px]">Company Name</th>}
                {visibleColumns.phone && <th className="px-4 py-2.5 whitespace-nowrap">Phone</th>}
                {visibleColumns.email && <th className="px-4 py-2.5 whitespace-nowrap min-w-[140px]">Email</th>}
                {visibleColumns.address && <th className="px-4 py-2.5 whitespace-nowrap min-w-[140px]">Address</th>}
                {visibleColumns.city && <th className="px-4 py-2.5 whitespace-nowrap">City</th>}
                {visibleColumns.status && <th className="px-4 py-2.5 whitespace-nowrap">Status</th>}
                {visibleColumns.actions && <th className="px-4 py-2.5 whitespace-nowrap text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-col text-xs text-text-main">
              {paginatedCompanies.map((company) => (
                <tr key={company.id} className="hover:bg-orange-50/20 dark:hover:bg-slate-700/50 transition-colors group">
                  {visibleColumns.id && (
                    <td className="px-4 py-2.5 font-mono font-semibold text-text-muted whitespace-nowrap">
                      #{company.id}
                    </td>
                  )}

                  {visibleColumns.logo && (
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {company.logo_url ? (
                        <img
                          src={convertFileSrc(company.logo_url)}
                          alt={company.name}
                          className="w-8 h-8 rounded object-cover border border-border-col"
                          onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                        />
                      ) : (
                        <div className="w-8 h-8 rounded bg-main-bg flex items-center justify-center text-text-muted border border-border-col">
                          <FaImage className="text-sm" />
                        </div>
                      )}
                    </td>
                  )}

                  {visibleColumns.name && (
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-text-main text-xs truncate max-w-[150px]">
                        {company.name}
                      </div>
                    </td>
                  )}

                  {visibleColumns.phone && (
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {company.phone ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-main-bg border border-border-col text-text-main font-medium text-[11px]">
                          <FaPhoneAlt className="text-text-muted text-[9px]" />
                          {company.phone}
                        </span>
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                  )}

                  {visibleColumns.email && (
                    <td className="px-4 py-2.5 text-text-main truncate max-w-[140px]">
                      {company.email || <span className="text-text-muted">—</span>}
                    </td>
                  )}

                  {visibleColumns.address && (
                    <td className="px-4 py-2.5 text-text-main truncate max-w-[140px]">
                      {company.address || <span className="text-text-muted">—</span>}
                    </td>
                  )}

                  {visibleColumns.city && (
                    <td className="px-4 py-2.5 text-text-main truncate max-w-[100px]">
                      {company.city || <span className="text-text-muted">—</span>}
                    </td>
                  )}

                  {visibleColumns.status && (
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${company.is_active
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50"
                          : "bg-red-50 text-red-600 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/50"
                          }`}
                      >
                        <span
                          className={`w-1 h-1 rounded-full mr-1 ${company.is_active ? "bg-emerald-500" : "bg-red-500"
                            }`}
                        />
                        {company.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  )}

                  {visibleColumns.actions && (
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => navigate(`/company/edit/${company.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 text-[11px] font-semibold transition-all cursor-pointer dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/40"
                          title="Edit Company"
                        >
                          <FaEdit className="text-xs" /> Update
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {paginatedCompanies.length === 0 && !loading && (
                <tr>
                  <td colSpan={Object.values(visibleColumns).filter(Boolean).length} className="text-center py-10 text-text-muted">
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">🔍</div>
                      <p className="font-semibold text-text-main text-xs">No companies found</p>
                      <p className="text-[11px]">Try adjusting your search terms or clearing current filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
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
                <option key={n} value={n}>{n}</option>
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

export default Company_List;