use crate::AppState;
use db::dtos::brand::{BrandFilterInput, CreateBrandInput, UpdateBrandInput};
use db::entities::brand::Model as BrandModel;
use service::AppResult;
use tauri::State;

#[tauri::command]
pub async fn create_brand_command(
    state: State<'_, AppState>,
    payload: CreateBrandInput,
) -> AppResult<BrandModel> {
    state.brand_service.create_brand(payload).await
}

#[tauri::command]
pub async fn get_all_brands_command(
    state: State<'_, AppState>,
    filter: Option<BrandFilterInput>,
) -> AppResult<Vec<BrandModel>> {
    state.brand_service.fetch_all_brands(filter).await
}

#[tauri::command]
pub async fn get_brand_by_id_command(state: State<'_, AppState>, id: i32) -> AppResult<BrandModel> {
    state.brand_service.fetch_brand_by_id(id).await
}

#[tauri::command]
pub async fn update_brand_command(
    state: State<'_, AppState>,
    payload: UpdateBrandInput,
) -> AppResult<BrandModel> {
    state.brand_service.update_brand(payload).await
}

#[tauri::command]
pub async fn delete_brand_command(state: State<'_, AppState>, id: i32) -> AppResult<()> {
    state.brand_service.delete_brand(id).await
}
