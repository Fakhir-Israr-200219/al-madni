use tauri::State;
use db::dtos::product::{
    CreateProductDto, ProductFilterDto, ProductResponseDto, UpdateProductDto,
};
use db::entities::product::Model as ProductModel;
use service::AppResult;
use crate::AppState;

#[tauri::command]
pub async fn create_product_command(
    state: State<'_, AppState>,
    payload: CreateProductDto,
) -> AppResult<ProductModel> {
    state.product_service.create_product(payload).await
}

#[tauri::command]
pub async fn get_all_products_command(
    state: State<'_, AppState>,
    filter: Option<ProductFilterDto>,
) -> AppResult<Vec<ProductResponseDto>> {
    state.product_service.fetch_all_products(filter).await
}

#[tauri::command]
pub async fn get_product_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<ProductResponseDto> {
    state.product_service.fetch_product_by_id(id).await
}

#[tauri::command]
pub async fn update_product_command(
    state: State<'_, AppState>,
    payload: UpdateProductDto,
) -> AppResult<ProductModel> {
    state.product_service.update_product(payload).await
}

#[tauri::command]
pub async fn delete_product_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.product_service.delete_product(id).await
}