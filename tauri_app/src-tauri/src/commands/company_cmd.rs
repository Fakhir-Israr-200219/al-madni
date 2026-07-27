use tauri::State;
use db::entities::company::Model as CompanyModel;
use db::dtos::company::{CreateCompanyInput, UpdateCompanyInput};
use service::AppResult;
use crate::AppState;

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