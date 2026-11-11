use db::{establish_connection, RepoContainer};
use migration::{Migrator, MigratorTrait};
use service::{
    BrandService, CategoryService, CompanyService, CustomerService, DashboardService,
    EmployeeService, InvoiceService, PaymentService, ProductService, RoleService, SettingService,
};
use std::sync::Arc;
use tauri::Manager;
use tauri_plugin_dialog;
use tauri_plugin_fs;
pub mod commands;
use commands::*;

pub struct AppState {
    pub company_service: CompanyService,
    pub brand_service: BrandService,
    pub category_service: CategoryService,
    pub role_service: RoleService,
    pub customer_service: CustomerService,
    pub employee_service: EmployeeService,
    pub invoice_service: InvoiceService,
    pub product_service: ProductService,
    pub payment_service: PaymentService,
    pub dashboard_service: DashboardService,
    pub setting_service: SettingService,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let handle = app.handle().clone();

            // ✅ 1. AppData ka path nikaalo (setup ke andar)
            let app_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to get app data dir");

            // ✅ 2. Folder banao (agar nahi hai)
            if !app_dir.exists() {
                std::fs::create_dir_all(&app_dir).expect("Failed to create app data dir");
            }

            // ✅ 3. Database ka full path banao
            let db_path = app_dir.join("cats.db");

            tauri::async_runtime::block_on(async move {
                // ✅ 4. Sirf db_path pass karo (na ke app.handle)
                let db_conn = establish_connection(&db_path)
                    .await
                    .expect("Failed to connect to SQLite database");

                // Migrations run
                Migrator::up(&db_conn, None)
                    .await
                    .expect("Failed to run database migrations");

                // Dependency Injection
                let repos = Arc::new(RepoContainer::new(db_conn));
                let company_service = CompanyService::new(repos.clone());
                let brand_service = BrandService::new(repos.clone());
                let category_service = CategoryService::new(repos.clone());
                let employee_service = EmployeeService::new(repos.clone());
                let role_service = RoleService::new(repos.clone());
                let customer_service = CustomerService::new(repos.clone());
                let invoice_service = InvoiceService::new(repos.clone());
                let product_service = ProductService::new(repos.clone());
                let payment_service = PaymentService::new(repos.clone());
                let dashboard_service = DashboardService::new(repos.clone());
                let setting_service = SettingService::new(repos.clone());

                let state = AppState {
                    company_service,
                    brand_service,
                    category_service,
                    employee_service,
                    role_service,
                    customer_service,
                    invoice_service,
                    product_service,
                    payment_service,
                    dashboard_service,
                    setting_service,
                };

                handle.manage(state);

                println!("🚀 Database, Companies, and Brands Services successfully initialized!");
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Company Handlers
            register_company_command,
            get_all_companies_command,
            update_company_command,
            get_company_by_id_command,
            delete_company_command,
            copy_company_logo_command,
            // Brand Handlers
            create_brand_command,
            get_all_brands_command,
            get_brand_by_id_command,
            update_brand_command,
            delete_brand_command,
            // category Handlers
            create_category_command,
            get_all_categories_command,
            get_category_by_id_command,
            update_category_command,
            delete_category_command,
            // Customer Handlers
            create_customer_command,
            get_all_customers_command,
            get_customer_by_id_command,
            update_customer_command,
            delete_customer_command,
            // Employee Commands
            create_employee_command,
            get_all_employees_command,
            get_employee_by_id_command,
            update_employee_command,
            delete_employee_command,
            // Invoice Commands
            create_invoice_command,
            get_invoice_with_line_items_command,
            get_all_invoices_command,
            get_invoice_by_id_command,
            get_invoice_by_number_command,
            update_invoice_command,
            delete_invoice_command,
            // Product Commands
            create_product_command,
            get_all_products_command,
            get_product_by_id_command,
            update_product_command,
            delete_product_command,
            copy_product_image_command,
            // Role Commands
            create_role_command,
            get_all_roles_command,
            get_role_by_id_command,
            update_role_command,
            delete_role_command,
            // generate_handler! mein:
            record_payment_command,
            update_payment_command,
            get_payment_by_id_command,
            get_all_payments_command,
            get_payments_by_invoice_id_command,
            get_payments_by_customer_id_command,
            delete_payment_command,
            delete_payments_by_invoice_id_command,
            delete_payments_by_customer_id_command,
            // dashboard comd
            get_dashboard_overview_command,
            // setting cmd
            get_settings_command,
            update_settings_command,
            verify_pin_command,
            //export cmd
            export_data_csv_command,
            print_invoice_direct,
            get_print_batch_command
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
