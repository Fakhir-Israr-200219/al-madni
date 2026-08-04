import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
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
import { appDataDir, join } from '@tauri-apps/api/path';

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

  // Merge saved columns with defaults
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

  const handleExportCSV = useCallback(() => {
    if (filteredCompanies.length === 0) {
      alert("No data available to export");
      return;
    }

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
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `companies_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredCompanies]);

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

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* HEADER */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
            Company Directory
          </h1>
          <p className="text-xs text-gray-400">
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
      <div className="bg-white rounded-xl p-3 shadow-xs border border-gray-100 space-y-3 w-full">
        {/* Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          {/* Name, Phone, Email inputs... (same as before) */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Company Name:</label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. Tech Solutions"
                value={nameFilter}
                onChange={(e) => handleFilterChange(setNameFilter, e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {nameFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setNameFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Phone:</label>
            <div className="relative w-full">
              <FaPhoneAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. +92-300"
                value={phoneFilter}
                onChange={(e) => handleFilterChange(setPhoneFilter, e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {phoneFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setPhoneFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Email:</label>
            <div className="relative w-full">
              <FaEnvelope className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. info@company.com"
                value={emailFilter}
                onChange={(e) => handleFilterChange(setEmailFilter, e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {emailFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setEmailFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full pt-1 border-t border-gray-100">
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Address:</label>
            <div className="relative w-full">
              <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. Street 123"
                value={addressFilter}
                onChange={(e) => handleFilterChange(setAddressFilter, e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {addressFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setAddressFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">City:</label>
            <div className="relative w-full">
              <FaCity className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="e.g. Lahore"
                value={cityFilter}
                onChange={(e) => handleFilterChange(setCityFilter, e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {cityFilter && (
                <button
                  type="button"
                  onClick={() => handleFilterChange(setCityFilter, "")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => handleFilterChange(setStatusFilter, e.target.value as "all" | "active" | "inactive")}
              className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 font-medium outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
        </div>

        {/* Row 3: ID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full pt-1 border-t border-gray-100">
          <form onSubmit={handleSearchById} className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-gray-600">Company ID:</label>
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
          <div className="flex flex-col gap-1 w-full justify-end" />
          <div className="flex flex-col gap-1 w-full justify-end" />
        </div>

        {/* Row 4: Actions */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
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
              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <FaTimes className="text-[10px]" /> Clear ID Result
            </button>
          )}
          <button
            type="button"
            onClick={handleSearchById}
            className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
          >
            Find by ID
          </button>
        </div>
      </div>

      {/* DATA GRID */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden w-full">
        {/* Status Bar */}
        <div className="px-4 py-2 bg-gray-50/60 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong>{paginatedCompanies.length}</strong> of <strong>{filteredCompanies.length}</strong> entries
            </span>
            {loading && (
              <span className="text-orange-600 font-medium text-[11px] animate-pulse">Updating...</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Export current list to CSV"
            >
              <FaDownload className="text-[10px] text-gray-500" /> Export
            </button>
            <div className="relative">
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white text-xs font-semibold hover:bg-gray-50 transition-all shadow-2xs cursor-pointer"
              >
                <FaColumns className="text-[10px]" /> Columns <FaChevronDown className="text-[8px] opacity-60" />
              </button>
              {showColumns && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowColumns(false)} />
                  <div className="absolute right-0 top-8 z-20 bg-white rounded-xl shadow-lg border border-gray-100 p-2 w-48 space-y-1 max-h-64 overflow-y-auto">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-2 py-0.5 sticky top-0 bg-white z-10">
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
              <tr className="bg-gray-50/40 border-b border-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wider">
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
            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {paginatedCompanies.map((company) => (
                <tr key={company.id} className="hover:bg-orange-50/20 transition-colors group">
                  {/* ID */}
                  {visibleColumns.id && (
                    <td className="px-4 py-2.5 font-mono font-semibold text-gray-500 whitespace-nowrap">
                      #{company.id}
                    </td>
                  )}

                  {/* LOGO - properly wrapped in <td> */}
                  {visibleColumns.logo && (
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {company.logo_url ? (
                        <img
                          src={convertFileSrc(company.logo_url)}
                          alt={company.name}
                          className="w-8 h-8 rounded object-cover border border-gray-200"
                          onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                        />
                      ) : (
                        <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-400">
                          <FaImage className="text-sm" />
                        </div>
                      )}
                    </td>
                  )}

                  {/* NAME */}
                  {visibleColumns.name && (
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-gray-900 text-xs truncate max-w-[150px]">
                        {company.name}
                      </div>
                    </td>
                  )}

                  {/* PHONE */}
                  {visibleColumns.phone && (
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {company.phone ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium text-[11px]">
                          <FaPhoneAlt className="text-gray-400 text-[9px]" />
                          {company.phone}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  )}

                  {/* EMAIL */}
                  {visibleColumns.email && (
                    <td className="px-4 py-2.5 text-gray-700 truncate max-w-[140px]">
                      {company.email || <span className="text-gray-400">—</span>}
                    </td>
                  )}

                  {/* ADDRESS */}
                  {visibleColumns.address && (
                    <td className="px-4 py-2.5 text-gray-700 truncate max-w-[140px]">
                      {company.address || <span className="text-gray-400">—</span>}
                    </td>
                  )}

                  {/* CITY */}
                  {visibleColumns.city && (
                    <td className="px-4 py-2.5 text-gray-700 truncate max-w-[100px]">
                      {company.city || <span className="text-gray-400">—</span>}
                    </td>
                  )}

                  {/* STATUS */}
                  {visibleColumns.status && (
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${company.is_active
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-600 border border-red-200"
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

                  {/* ACTIONS */}
                  {visibleColumns.actions && (
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => navigate(`/company/edit/${company.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 text-[11px] font-semibold transition-all cursor-pointer"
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
                  <td colSpan={Object.values(visibleColumns).filter(Boolean).length} className="text-center py-10 text-gray-400">
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">🔍</div>
                      <p className="font-semibold text-gray-700 text-xs">No companies found</p>
                      <p className="text-[11px]">Try adjusting your search terms or clearing current filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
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
                <option key={n} value={n}>{n}</option>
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

export default Company_List;