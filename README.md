# POS System

A cross-platform desktop **Point-of-Sale & Invoicing** application built with **Tauri 2 + Rust** and **React 19 + TypeScript**. Supports multi-company hierarchies, product/catalog management, invoicing with PDF export, payments, role-based employees, and an analytics dashboard.

## ✨ Features

- **Multi-company hierarchy** — organizational tree with cascading filters
- **Invoicing** — create/merge invoices, company branding, date-range filters, search, PDF export
- **Catalog** — products, brands, categories management
- **Customers & Payments** — full CRUD with payment tracking
- **Employees & Roles** — role-based access control (RBAC)
- **Analytics Dashboard** — interactive charts (Recharts + ApexCharts)
- **Settings** — app configuration module

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop Shell | Tauri 2 |
| Backend | Rust (Cargo workspace) |
| Frontend | React 19, TypeScript, Vite |
| State | Redux Toolkit |
| Routing | React Router 7 |
| Charts | Recharts, ApexCharts |
| PDF | jsPDF + html2canvas-pro |
| Icons | lucide-react |
| Database | _Add your DB here (e.g., SQLite / PostgreSQL)_ |

## 🏗 Architecture

Clean separation via a Rust Cargo workspace:

```
POS/
├── db/              # Data access layer + DTOs
├── migration/       # Database schema migrations
├── service/         # Business logic (invoice, product, company, payment, ...)
└── tauri_app/
    ├── src/         # React + TypeScript frontend
    └── src-tauri/   # Tauri Rust shell + commands
```

**Layers:** `UI (React) → Tauri commands → service (business logic) → db (data) → migration (schema)`

## 🚀 Getting Started

### Prerequisites

- **Rust** 1.84+
- **Node.js** 18+
- [Tauri 2 system dependencies](https://tauri.app/start/prerequisites/)

### Installation

```bash
git clone https://github.com/Fakhir-Israr-200219/POS.git
cd POS/tauri_app
npm install
```

### Development

```bash
npm run tauri dev
```

### Production Build

```bash
npm run tauri build
```

The bundled installer will be in `tauri_app/src-tauri/target/release/bundle/`.

## 📁 Project Structure

_Optional: add per-module breakdown if helpful._

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you'd like to change.

## 📄 License

_Add your license here (e.g., MIT)._

## 👤 Author

**Fakhir Israr** — [GitHub](https://github.com/Fakhir-Israr-200219)
