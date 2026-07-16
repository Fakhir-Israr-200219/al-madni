import React from "react";
import ReactDOM from "react-dom/client";
// import App from "./App";
import { router } from "./router";
import { RouterProvider } from "react-router-dom";
import { store } from "./app/store";
import { Provider } from 'react-redux'
import './index.css'

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
      {/* <App /> */}
    </Provider>
  </React.StrictMode>,
);
