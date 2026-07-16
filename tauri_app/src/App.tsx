import { useState, FormEvent, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import "./App.css";

// Rust models ke mutabiq types
interface CompanyModel {
  id: number;
  name: string;
  phone: string | null;
}

interface AppError {
  type: string;
  message: string;
}

function App() {
  // --- States ---
  const [name, setName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [companies, setCompanies] = useState<CompanyModel[]>([]);
  
  // Status & Messages
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [statusColor, setStatusColor] = useState<string>("black");

  // Edit/Update tracking states
  const [editingId, setEditingId] = useState<number | null>(null);

  // Search single company state
  const [searchId, setSearchId] = useState<string>("");
  const [searchedCompany, setSearchedCompany] = useState<CompanyModel | null>(null);

  // --- 1. Fetch All Companies (get_all_companies_command) ---
  const fetchCompanies = async () => {
    try {
      const data = await invoke<CompanyModel[]>("get_all_companies_command");
      setCompanies(data);
    } catch (error) {
      console.error("Failed to fetch companies:", error);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  // --- 2 & 3. Submit Handler (Create OR Update) ---
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (editingId !== null) {
      // **Update Command (update_company_command)**
      setStatusMsg("Updating...");
      setStatusColor("blue");

      try {
        const response = await invoke<CompanyModel>("update_company_command", {
          payload: {
            id: editingId,
            name: name,
            phone: phone.trim() === "" ? null : phone,
          },
        });

        setStatusMsg(`Success! Company ID: ${response.id} updated.`);
        setStatusColor("green");
        resetForm();
        await fetchCompanies();
      } catch (error) {
        handleError(error);
      }
    } else {
      // **Create Command (register_company_command)**
      setStatusMsg("Saving...");
      setStatusColor("blue");

      try {
        const response = await invoke<CompanyModel>("register_company_command", {
          payload: {
            name: name,
            phone: phone.trim() === "" ? null : phone,
          },
        });

        setStatusMsg(`Success! Saved with ID: ${response.id}`);
        setStatusColor("green");
        resetForm();
        await fetchCompanies();
      } catch (error) {
        handleError(error);
      }
    }
  };

  // --- 4. Get Company By ID (get_company_by_id_command) ---
  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!searchId) return;

    try {
      const idNum = parseInt(searchId);
      const data = await invoke<CompanyModel>("get_company_by_id_command", { id: idNum });
      setSearchedCompany(data);
      setStatusMsg(`Found company: ${data.name}`);
      setStatusColor("green");
    } catch (error) {
      setSearchedCompany(null);
      handleError(error);
    }
  };

  // --- 5. Delete Company (delete_company_command) ---
  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this company?")) return;

    setStatusMsg("Deleting...");
    setStatusColor("blue");

    try {
      await invoke("delete_company_command", { id });
      setStatusMsg(`Company ID: ${id} deleted successfully.`);
      setStatusColor("green");
      
      // Agar hum usi company ko edit kar rahe thay jise delete kiya, to form reset kar do
      if (editingId === id) {
        resetForm();
      }

      await fetchCompanies();
    } catch (error) {
      handleError(error);
    }
  };

  // --- Helper Functions ---
  const startEdit = (company: CompanyModel) => {
    setEditingId(company.id);
    setName(company.name);
    setPhone(company.phone || "");
    setStatusMsg(`Editing Company ID: ${company.id}`);
    setStatusColor("orange");
  };

  const resetForm = () => {
    setName("");
    setPhone("");
    setEditingId(null);
  };

  const handleError = (error: any) => {
    console.error("Rust Error:", error);
    const err = error as AppError;
    setStatusMsg(`Error: ${err.message || JSON.stringify(error)}`);
    setStatusColor("red");
  };

  return (
    <main className="container" style={{ padding: "20px", fontFamily: "sans-serif" }}>
      <h1>Tauri + React + Sea-ORM (Companies Manager)</h1>

      {/* --- Section A: Create / Update Form --- */}
      <div className="form-container" style={{ border: "1px solid #ccc", padding: "15px", borderRadius: "8px", marginBottom: "20px" }}>
        <h2>{editingId !== null ? `Edit Company (ID: ${editingId})` : "Register New Company"}</h2>
        
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Enter Company Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
          />
          <input
            type="text"
            placeholder="Enter Phone (Optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{ padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
          />
          <button type="submit" style={{ padding: "8px 15px", backgroundColor: editingId !== null ? "orange" : "blue", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
            {editingId !== null ? "Update Company" : "Save Company"}
          </button>

          {editingId !== null && (
            <button type="button" onClick={resetForm} style={{ padding: "8px 15px", backgroundColor: "gray", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
              Cancel
            </button>
          )}
        </form>

        <p style={{ color: statusColor, fontWeight: "bold", marginTop: "10px" }}>{statusMsg}</p>
      </div>

      {/* --- Section B: Search By ID --- */}
      <div className="search-container" style={{ border: "1px solid #ccc", padding: "15px", borderRadius: "8px", marginBottom: "20px" }}>
        <h2>Search Company By ID</h2>
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "10px" }}>
          <input
            type="number"
            placeholder="Enter Company ID"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            required
            style={{ padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
          />
          <button type="submit" style={{ padding: "8px 15px", backgroundColor: "purple", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
            Search
          </button>
          {searchedCompany && (
            <button type="button" onClick={() => { setSearchedCompany(null); setSearchId(""); }} style={{ padding: "8px 15px", backgroundColor: "gray", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
              Clear Search
            </button>
          )}
        </form>

        {searchedCompany && (
          <div style={{ marginTop: "10px", padding: "10px", backgroundColor: "#eef", borderRadius: "4px" }}>
            <strong>Found:</strong> ID: {searchedCompany.id} | Name: {searchedCompany.name} | Phone: {searchedCompany.phone || "N/A"}
          </div>
        )}
      </div>

      {/* --- Section C: Companies List Table with Edit and Delete --- */}
      <div className="list-container">
        <h2>Registered Companies ({companies.length})</h2>
        {companies.length === 0 ? (
          <p style={{ color: "gray" }}>No companies registered yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "10px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f2f2f2" }}>
                <th style={{ padding: "10px", border: "1px solid #ddd", textAlign: "left" }}>ID</th>
                <th style={{ padding: "10px", border: "1px solid #ddd", textAlign: "left" }}>Company Name</th>
                <th style={{ padding: "10px", border: "1px solid #ddd", textAlign: "left" }}>Phone Number</th>
                <th style={{ padding: "10px", border: "1px solid #ddd", textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id} style={{ borderBottom: "1px solid #ddd" }}>
                  <td style={{ padding: "10px", border: "1px solid #ddd" }}>{company.id}</td>
                  <td style={{ padding: "10px", border: "1px solid #ddd" }}>{company.name}</td>
                  <td style={{ padding: "10px", border: "1px solid #ddd" }}>
                    {company.phone ? company.phone : <em style={{ color: "gray" }}>Not Provided</em>}
                  </td>
                  <td style={{ padding: "10px", border: "1px solid #ddd", textAlign: "center" }}>
                    <button 
                      onClick={() => startEdit(company)} 
                      style={{ marginRight: "10px", padding: "5px 10px", backgroundColor: "orange", color: "white", border: "none", borderRadius: "3px", cursor: "pointer" }}
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => handleDelete(company.id)} 
                      style={{ padding: "5px 10px", backgroundColor: "red", color: "white", border: "none", borderRadius: "3px", cursor: "pointer" }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}

export default App;



