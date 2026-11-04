import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import { router } from "./router";
import { RouterProvider } from "react-router-dom";
import { store } from "./app/store";
import { Provider, useDispatch } from 'react-redux'
import './index.css'
import { GlobalToast } from "./components/GlobalToast";
import { fetchSettings } from "./app/Slices/settingSlice";

// ✅ Naya Component jo App load hote hi Dark mode check karega
const ThemeInitializer = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Database se settings fetch karo
    // @ts-ignore (Agar dispatch ka type masla kare toh)
    dispatch(fetchSettings()).then((action: any) => {
      if (action.payload?.settings) {
        const isDark = action.payload.settings["dark_mode"] === "true";
        if (isDark) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      }
    });
  }, [dispatch]);

  return <>{children}</>;
};

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Provider store={store}>
      <ThemeInitializer>
        <RouterProvider router={router} />
        <GlobalToast />
      </ThemeInitializer>
    </Provider>
  </React.StrictMode>,
);