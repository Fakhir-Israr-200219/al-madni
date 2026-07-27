import { createBrowserRouter } from "react-router-dom";
import Layout from "./shear/Layout";
import Dashboard from "./screens/Dashboard";
// import App from "./App";
import Company_List from "./screens/company/Company_List";
import Company_create_update from "./screens/company/Company_create_update";
import NotFound from "./screens/NotFound";
import Brand_List from "./screens/brand/Brand_List";
import Brand_create_update from "./screens/brand/Brand_create_update";
export const router = createBrowserRouter([
    {
        path: "/",
        element: <Layout />,
        children: [
            // Dashboard & Existing Routes
            { path: "/", element: <Dashboard /> },

            { path: "/app", element: <Company_List /> },
            { path: "/app_create", element: <Company_create_update /> },
            { path: "/app_create/:id", element: <Company_create_update /> },

            { path: "/brand", element: <Brand_List /> },
            { path: "/brand_create", element: <Brand_create_update /> },
            { path: "/brand_create/:id", element: <Brand_create_update /> },

            /* =========================================================
               POS MODULES ROUTES (Import components when created)
               ========================================================= */

            // 1. Product Module
            // { path: "/products", element: <Product_List /> },
            // { path: "/products/create", element: <Product_Create_Update /> },
            // { path: "/products/edit/:id", element: <Product_Create_Update /> },

            // 2. Category Module
            // { path: "/categories", element: <Category_List /> },
            // { path: "/categories/create", element: <Category_Create_Update /> },
            // { path: "/categories/edit/:id", element: <Category_Create_Update /> },

            // 3. Customer Module
            // { path: "/customers", element: <Customer_List /> },
            // { path: "/customers/create", element: <Customer_Create_Update /> },
            // { path: "/customers/edit/:id", element: <Customer_Create_Update /> },

            // 4. Employee Module
            // { path: "/employees", element: <Employee_List /> },
            // { path: "/employees/create", element: <Employee_Create_Update /> },
            // { path: "/employees/edit/:id", element: <Employee_Create_Update /> },

            // 5. Role & Permissions Module
            // { path: "/roles", element: <Role_List /> },
            // { path: "/roles/create", element: <Role_Create_Update /> },
            // { path: "/roles/edit/:id", element: <Role_Create_Update /> },

            // 6. Invoice / Billing Module
            // { path: "/invoices", element: <Invoice_List /> },
            // { path: "/pos", element: <POS_Billing_Screen /> },
            // { path: "/invoices/:id", element: <Invoice_Detail /> },

            // 404 Catch-All (Hamesha end me rehna chahiye)
            { path: "*", element: <NotFound /> }
        ]
    }
])