import { createBrowserRouter } from "react-router-dom";
import Layout from "./shear/Layout";
import Dashboard from "./screens/Dashboard";
// import App from "./App";
import Company_List from "./screens/company/Company_List";
import Company_create_update from "./screens/company/Company_create_update";
import NotFound from "./screens/NotFound";
export const router = createBrowserRouter([
    {
        path: "/",
        element: <Layout />,
        children: [
            { path: "/", element: <Dashboard /> },
            {path:"/app", element: <Company_List/>},
            {path:"/app_create" ,element : <Company_create_update/>},
            {path:"/app_create/:id" ,element : <Company_create_update/>},
            {path:"*",element:<NotFound/>}
        ]

    }
])