use std::sync::Arc;
use tauri::Manager;
// use sea_orm::{ConnectionTrait, Statement, DbBackend};
use migration::{Migrator, MigratorTrait};

use db::entities::company::Model as CompanyModel;
use db::repositories::company_repo::{CreateCompanyInput, UpdateCompanyInput};
use db::{establish_connection, RepoContainer};
use service::{AppResult, CompanyService};

pub struct AppState {
    pub company_service: CompanyService,
}

// 1. TAURI COMMAND: Create Company
#[tauri::command]
async fn register_company_command(
    state: tauri::State<'_, AppState>,
    payload: CreateCompanyInput,
) -> AppResult<CompanyModel> {
    state.company_service.register_company(payload).await
}

// 2. TAURI COMMAND: Fetch All Companies
#[tauri::command]
async fn get_all_companies_command(
    state: tauri::State<'_, AppState>,
) -> AppResult<Vec<CompanyModel>> {
    state.company_service.fetch_all_companies().await
}

// 3. TAURI COMMAND: Update Company
#[tauri::command]
async fn update_company_command(
    state: tauri::State<'_, AppState>,
    payload: UpdateCompanyInput,
) -> AppResult<CompanyModel> {
    state.company_service.update_company(payload).await
}

// 4. TAURI COMMAND: Get Company By ID
#[tauri::command]
async fn get_company_by_id_command(
    state: tauri::State<'_, AppState>,
    id: i32,
) -> AppResult<CompanyModel> {
    state.company_service.fetch_company_by_id(id).await
}

// 5. TAURI COMMAND: Delete Company
#[tauri::command]
async fn delete_company_command(
    state: tauri::State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.company_service.delete_company(id).await
}

// Main Entry Point
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let handle = app.handle().clone();

            tauri::async_runtime::block_on(async move {
                // Database Initialize karo
                let db_conn = establish_connection()
                    .await
                    .expect("Failed to connect to SQLite database");

                // Migrations run karo
                Migrator::up(&db_conn, None)
                    .await
                    .expect("Failed to run database migrations");

                // Dependency Injection
                let repos = Arc::new(RepoContainer::new(db_conn));
                let company_service = CompanyService::new(repos);
                
                let state = AppState { company_service };
                handle.manage(state);

                println!("🚀 Database and Services successfully initialized!");
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            register_company_command,
            get_all_companies_command,
            update_company_command,
            get_company_by_id_command,
            delete_company_command
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

