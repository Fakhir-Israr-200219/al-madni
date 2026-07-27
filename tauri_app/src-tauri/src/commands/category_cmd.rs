use tauri::State;
use db::dtos::category::{
    CategoryFilterDto, CategoryResponseDto, CreateCategoryDto, UpdateCategoryDto,
};
use service::AppResult;
use crate::AppState;

#[tauri::command]
pub async fn create_category_command(
    state: State<'_, AppState>,
    payload: CreateCategoryDto,
) -> AppResult<CategoryResponseDto> {
    state.category_service.create_category(payload).await
}

#[tauri::command]
pub async fn get_all_categories_command(
    state: State<'_, AppState>,
    filter: Option<CategoryFilterDto>,
) -> AppResult<Vec<CategoryResponseDto>> {
    state.category_service.fetch_all_categories(filter).await
}

#[tauri::command]
pub async fn get_category_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<CategoryResponseDto> {
    state.category_service.fetch_category_by_id(id).await
}

#[tauri::command]
pub async fn update_category_command(
    state: State<'_, AppState>,
    payload: UpdateCategoryDto,
) -> AppResult<CategoryResponseDto> {
    state.category_service.update_category(payload).await
}

#[tauri::command]
pub async fn delete_category_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.category_service.delete_category(id).await
}