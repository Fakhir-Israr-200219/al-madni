// // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
// #[tauri::command]
// fn greet(name: &str) -> String {
//     format!("Hello, {}! You've been greeted from Rust!", name)
// }

// #[cfg_attr(mobile, tauri::mobile_entry_point)]
// pub fn run() {
//     tauri::Builder::default()
//         .plugin(tauri_plugin_opener::init())
//         .invoke_handler(tauri::generate_handler![greet])
//         .run(tauri::generate_context!())
//         .expect("error while running tauri application");
// }

// G:\POS\tauri_app\src-tauri\src\lib.rs
// G:\POS\tauri_app\src-tauri\src\lib.rs

use db::entities::company::Model as CompanyModel;
use db::repositories::company_repo::CreateCompanyInput;
use db::{establish_connection, RepoContainer};
use migration::{Migrator, MigratorTrait};
use service::AppResult;
use service::CompanyService;
use std::sync::Arc;
use tauri::Manager;
use sea_orm::{ConnectionTrait, Statement, DbBackend}; // 🔥 Yeh line error ko khatam karegi

// 1. AppState Jo Poori App Mein Shared Hoga
pub struct AppState {
    pub company_service: CompanyService,
}

// 2. TAURI COMMAND: Create Company
#[tauri::command]
async fn register_company_command(
    state: tauri::State<'_, AppState>,
    payload: CreateCompanyInput, // Direct parameters struct!
) -> AppResult<CompanyModel> {
    println!(
        "Tauri: Received request to create company: {}",
        payload.name
    );
    state.company_service.register_company(payload).await
}

// 3. TAURI COMMAND: Fetch All Companies
#[tauri::command]
async fn get_all_companies_command(
    state: tauri::State<'_, AppState>,
) -> AppResult<Vec<CompanyModel>> {
    println!("Tauri: Received request to fetch all companies");
    state.company_service.fetch_all_companies().await
}

// 4. Main Entry Point Jo DB Aur Services Run Karega
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // Setup block block async nahi hota, is liye hum tokio runtime use kar ke
            // database connection initialize karte hain aur block hone se bachate hain.
            let handle = app.handle().clone();

            tauri::async_runtime::block_on(async move {
                // Database connect karo (cats.db automatic ban jayegi)
                let db_conn = establish_connection()
                    .await
                    .expect("Failed to connect to SQLite database");

                Migrator::up(&db_conn, None)
                    .await
                    .expect("Failed to run database migrations");

                use sea_orm::{ConnectionTrait, DbBackend, Statement};
                let result = db_conn
                    .query_all(Statement::from_string(
                        DbBackend::Sqlite,
                        "SELECT name FROM sqlite_master WHERE type='table';".to_owned(),
                    ))
                    .await
                    .expect("Failed to query tables");

                println!("🔍 Tables in database:");
                for row in result {
                    let name: String = row.try_get("", "name").unwrap();
                    println!("  - {}", name);
                }

                println!(
                    "🔍 Current working directory: {:?}",
                    std::env::current_dir()
                );
                // Repositories ka container banao
                let repos = Arc::new(RepoContainer::new(db_conn));

                // Service layer ko container do
                let company_service = CompanyService::new(repos);

                // AppState initialize kar ke Tauri ko de do
                let state = AppState { company_service };
                handle.manage(state); // Now this works perfectly!

                println!("🚀 Database and Services successfully initialized!");
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            register_company_command,
            get_all_companies_command
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
