import { createBrowserRouter } from "react-router-dom";
import Layout from "./shear/Layout";
import Dashboard from "./screens/Dashboard";
import App from "./App";
export const router = createBrowserRouter([
    {
        path: "/",
        element: <Layout />,
        children: [
            { path: "/", element: <Dashboard /> },
            {path:"/app", element: <App/>}
        ]

    }
])