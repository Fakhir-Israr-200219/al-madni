import { useState, FormEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import "./App.css";

// Rust se jo company model wapas aayega uski types define kar di
interface CompanyModel {
  id: number;
  name: String;
  phone: String | null;
}

// Global Error ka interface jo humne Rust mein banaya tha
interface AppError {
  type: string;
  message: string;
}

function App() {
  // 1. React States variables ko control karne ke liye
  const [name, setName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [statusColor, setStatusColor] = useState<string>("black");

  // 2. Form Submit Handler Function
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); // Page refresh hone se roko

    setStatusMsg("Saving...");
    setStatusColor("blue");

    try {
      // 🔥 Rust Backend Command call ho rahi hy
      const response = await invoke<CompanyModel>("register_company_command", {
        payload: {
          name: name,
          phone: phone.trim() === "" ? null : phone, // Empty string ko null banao
        },
      });

      // Success Message State update
      setStatusMsg(`Success! Company "${response.name}" saved with ID: ${response.id}`);
      setStatusColor("green");

      // Inputs clear karo state ke zariye
      setName("");
      setPhone("");

    } catch (error) {
      // 🛑 Backend Global Error dynamic catch handles
      console.error("Error from Rust:", error);
      const err = error as AppError;
      
      setStatusMsg(`Error: ${err.message || JSON.stringify(error)}`);
      setStatusColor("red");
    }
  };

  return (
    <main className="container">
      <h1>Welcome to Tauri + React</h1>

      <div className="form-container">
        <h2>Register New Company</h2>
        
        {/* React way: onSubmit event inject kiya */}
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Enter Company Name"
            value={name}
            onChange={(e) => setName(e.target.value)} // Name state sync
            required
          />
          <input
            type="text"
            placeholder="Enter Phone (Optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)} // Phone state sync
          />
          <button type="submit">Save Company</button>
        </form>

        {/* Status display element text dynamic rendering */}
        <p style={{ color: statusColor }}>{statusMsg}</p>
      </div>
    </main>
  );
}

export default App;