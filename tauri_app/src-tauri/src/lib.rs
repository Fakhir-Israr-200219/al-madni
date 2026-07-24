use std::sync::Arc;
use tauri::Manager;
use migration::{Migrator, MigratorTrait};

use db::entities::company::Model as CompanyModel;
use db::entities::brand::Model as BrandModel;

use db::repositories::company_repo::{CreateCompanyInput, UpdateCompanyInput};
use db::repositories::brand_repo::{CreateBrandInput, UpdateBrandInput};

use db::{establish_connection, RepoContainer};
use service::{AppResult, CompanyService, BrandService, brand_service::BrandFilterInput};

pub struct AppState {
    pub company_service: CompanyService,
    pub brand_service: BrandService,
}

// ==================== COMPANY COMMANDS ====================

#[tauri::command]
async fn register_company_command(
    state: tauri::State<'_, AppState>,
    payload: CreateCompanyInput,
) -> AppResult<CompanyModel> {
    state.company_service.register_company(payload).await
}

#[tauri::command]
async fn get_all_companies_command(
    state: tauri::State<'_, AppState>,
) -> AppResult<Vec<CompanyModel>> {
    state.company_service.fetch_all_companies().await
}

#[tauri::command]
async fn update_company_command(
    state: tauri::State<'_, AppState>,
    payload: UpdateCompanyInput,
) -> AppResult<CompanyModel> {
    state.company_service.update_company(payload).await
}

#[tauri::command]
async fn get_company_by_id_command(
    state: tauri::State<'_, AppState>,
    id: i32,
) -> AppResult<CompanyModel> {
    state.company_service.fetch_company_by_id(id).await
}

#[tauri::command]
async fn delete_company_command(
    state: tauri::State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.company_service.delete_company(id).await
}

// ==================== BRAND COMMANDS ====================

#[tauri::command]
async fn create_brand_command(
    state: tauri::State<'_, AppState>,
    payload: CreateBrandInput,
) -> AppResult<BrandModel> {
    state.brand_service.create_brand(payload).await
}

#[tauri::command]
async fn get_all_brands_command(
    state: tauri::State<'_, AppState>,
    filter: Option<BrandFilterInput>,
) -> AppResult<Vec<BrandModel>> {
    state.brand_service.fetch_all_brands(filter).await
}

#[tauri::command]
async fn get_brand_by_id_command(
    state: tauri::State<'_, AppState>,
    id: i32,
) -> AppResult<BrandModel> {
    state.brand_service.fetch_brand_by_id(id).await
}

#[tauri::command]
async fn update_brand_command(
    state: tauri::State<'_, AppState>,
    payload: UpdateBrandInput,
) -> AppResult<BrandModel> {
    state.brand_service.update_brand(payload).await
}

#[tauri::command]
async fn delete_brand_command(
    state: tauri::State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.brand_service.delete_brand(id).await
}

// ==================== MAIN ENTRY POINT ====================

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let handle = app.handle().clone();

            tauri::async_runtime::block_on(async move {
                // Database Initialize
                let db_conn = establish_connection()
                    .await
                    .expect("Failed to connect to SQLite database");

                // Migrations run
                Migrator::up(&db_conn, None)
                    .await
                    .expect("Failed to run database migrations");

                // Dependency Injection
                let repos = Arc::new(RepoContainer::new(db_conn));
                let company_service = CompanyService::new(repos.clone());
                let brand_service = BrandService::new(repos);

                let state = AppState {
                    company_service,
                    brand_service,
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
            // Brand Handlers
            create_brand_command,
            get_all_brands_command,
            get_brand_by_id_command,
            update_brand_command,
            delete_brand_command
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}