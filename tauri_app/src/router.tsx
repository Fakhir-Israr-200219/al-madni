import { createBrowserRouter } from "react-router-dom";
import Layout from "./shear/Layout";
import Dashboard from "./screens/Dashboard";
// import App from "./App";
import Company_List from "./screens/company/Company_List";
import Company_create_update from "./screens/company/Company_create_update";
import NotFound from "./screens/NotFound";
import Brand_List from "./screens/brand/Brand_List";
import Brand_create_update from "./screens/brand/Brand_create_update";
import Category_Create_Update from "./screens/category/Category_create_update";
import Category_List from "./screens/category/Categry_list";
import Product_List from "./screens/product/Product_list";
import Product_Create_Update from "./screens/product/Product_create_update";
import Customer_List from "./screens/customer/Customer_list";
import Customer_Create_Update from "./screens/customer/Customer_create_update";
import Employee_List from "./screens/employee/Employee_list";
import Employee_Create_Update from "./screens/employee/Employee_create_update";
import Role_List from "./screens/role/Role_list";
import Role_Create_Update from "./screens/role/Role_create_update";
import Invoice_List from "./screens/invoice/Invoice_list";
import Invoice_Create_Update from "./screens/invoice/Invoice_create_update";
import Invoice_View from "./screens/invoice/Invoice_View";
import Credit_List from "./screens/credit/Credit_List";
import Credit_Create_Update from "./screens/credit/Credit_create_update";
import Payment_List from "./screens/payment/Payment_List";
import Payment_Create_Update from "./screens/payment/Payment_create_update";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <Layout />,
        children: [
            // Dashboard & Existing Routes
            { path: "/", element: <Dashboard /> },

            { path: "/company", element: <Company_List /> },
            { path: "/company/create", element: <Company_create_update /> },
            { path: "/company/edit/:id", element: <Company_create_update /> },

            { path: "/brand", element: <Brand_List /> },
            { path: "/brand_create", element: <Brand_create_update /> },
            { path: "/brand_create/:id", element: <Brand_create_update /> },

            /* =========================================================
               POS MODULES ROUTES (Import components when created)
               ========================================================= */

            // 1. Product Module
            { path: "/products", element: <Product_List /> },
            { path: "/products/create", element: <Product_Create_Update /> },
            { path: "/products/edit/:id", element: <Product_Create_Update /> },

            // 2. Category Module
            { path: "/categories", element: <Category_List /> },
            { path: "/categories/create", element: <Category_Create_Update /> },
            { path: "/categories/edit/:id", element: <Category_Create_Update /> },

            // 3. Customer Module
            { path: "/customers", element: <Customer_List /> },
            { path: "/customers/create", element: <Customer_Create_Update /> },
            { path: "/customers/edit/:id", element: <Customer_Create_Update /> },

            // 4. Employee Module
            { path: "/employees", element: <Employee_List /> },
            { path: "/employees/create", element: <Employee_Create_Update /> },
            { path: "/employees/edit/:id", element: <Employee_Create_Update /> },

            // 5. Role & Permissions Module
            { path: "/roles", element: <Role_List /> },
            { path: "/roles/create", element: <Role_Create_Update /> },
            { path: "/roles/edit/:id", element: <Role_Create_Update /> },

            // 6. Invoice / Billing Module
            { path: "/invoices", element: <Invoice_List /> },
            { path: "/invoices/create", element: <Invoice_Create_Update /> },
            { path: "/invoices/edit/:id", element: <Invoice_Create_Update /> },
            { path: "/invoices/view/:id", element: <Invoice_View /> },

            // 7. Credit Module
            { path: "/credits", element: <Credit_List /> },
            { path: "/credits/create", element: <Credit_Create_Update /> },
            { path: "/credits/edit/:id", element: <Credit_Create_Update /> },

            // 8. Payment Module
            { path: "/payments", element: <Payment_List /> },
            { path: "/payments/create", element: <Payment_Create_Update /> },
            { path: "/payments/edit/:id", element: <Payment_Create_Update /> },
            // 404 Catch-All (Hamesha end me rehna chahiye)
            { path: "*", element: <NotFound /> }
        ]
    }
])