use tauri::State;
use db::entities::company::Model as CompanyModel;
use db::dtos::company::{CreateCompanyInput, UpdateCompanyInput};
use service::AppResult;
use crate::AppState;
use tauri::Manager;

#[tauri::command]
pub async fn register_company_command(
    state: State<'_, AppState>,
    payload: CreateCompanyInput,
) -> AppResult<CompanyModel> {
    state.company_service.register_company(payload).await
}

#[tauri::command]
pub async fn get_all_companies_command(
    state: State<'_, AppState>,
) -> AppResult<Vec<CompanyModel>> {
    state.company_service.fetch_all_companies().await
}

#[tauri::command]
pub async fn update_company_command(
    state: State<'_, AppState>,
    payload: UpdateCompanyInput,
) -> AppResult<CompanyModel> {
    state.company_service.update_company(payload).await
}

#[tauri::command]
pub async fn get_company_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<CompanyModel> {
    state.company_service.fetch_company_by_id(id).await
}

#[tauri::command]
pub async fn delete_company_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.company_service.delete_company(id).await
}

#[tauri::command]
pub async fn copy_company_logo_command(
    app_handle: tauri::AppHandle,
    source_path: String,
    file_name: String,
) -> Result<String, String> {
    let app_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;

    let logos_dir = app_dir.join("logos");
    if !logos_dir.exists() {
        std::fs::create_dir_all(&logos_dir)
            .map_err(|e| format!("Failed to create logos directory: {}", e))?;
    }

    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs();
    let ext = std::path::Path::new(&file_name)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("png");
    let new_file_name = format!("logo_{}.{}", timestamp, ext);
    let dest_path = logos_dir.join(&new_file_name);

    std::fs::copy(&source_path, &dest_path)
        .map_err(|e| format!("Failed to copy file: {}", e))?;

    // ✅ Return absolute path
    let absolute_path = dest_path.to_str().unwrap().to_string();
    Ok(absolute_path)
}