import { configureStore } from "@reduxjs/toolkit";
import companyReducer from "./Slices/companySlice";
import brandReducer from "./Slices/brandSlice";
import employeeReducer from "./Slices/employeeSlice"
import productReducer from "./Slices/productSlice";
import invoiceReducer from "./Slices/invoiceSlice";
import roleReducer from "./Slices/roleSlice";
import customerReducer from "./Slices/customerSlice";
import categoryReducer from "./Slices/categorySlice";
import toastReducer from "./Slices/toastSlice";
import paymentReducer from "./Slices/paymentSlice";
import dashboardReducer from "./Slices/dashboardSlice";
import settingReducer from "./Slices/settingSlice";

export const store = configureStore({
  reducer: {
    // Yahan company reducer map ho gaya
    company: companyReducer,
    brand: brandReducer,
    employee: employeeReducer,
    invoice: invoiceReducer,
    product: productReducer,
    role: roleReducer,
    customer: customerReducer,
    category: categoryReducer,
    payment: paymentReducer,
    dashboard: dashboardReducer,
    setting : settingReducer,
    toast: toastReducer,
  },
  // Agar aapko koi custom middleware (jaise logging ya RTK Query) add nahi karna, 
  // to is line ko simple default par chora ja sakta hy:
  middleware: (getDefaultMiddleware) => getDefaultMiddleware(),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;