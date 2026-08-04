use tauri::State;
use db::dtos::product::{
    CreateProductDto, ProductFilterDto, ProductResponseDto, UpdateProductDto,
};
use tauri::Manager;
use std::fs;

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



#[tauri::command]
pub async fn copy_product_image_command(
    app_handle: tauri::AppHandle,
    source_path: String,
    file_name: String,
) -> Result<String, String> {
    // 1. Get app data directory
    let app_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;

    // 2. Create product_images folder
    let images_dir = app_dir.join("product_images");
    if !images_dir.exists() {
        fs::create_dir_all(&images_dir)
            .map_err(|e| format!("Failed to create product_images directory: {}", e))?;
    }

    // 3. Generate unique filename
    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs();
    let ext = std::path::Path::new(&file_name)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("png");
    let new_file_name = format!("product_{}.{}", timestamp, ext);
    let dest_path = images_dir.join(&new_file_name);

    // 4. Copy file
    fs::copy(&source_path, &dest_path)
        .map_err(|e| format!("Failed to copy file: {}", e))?;

    // 5. Return absolute path
    let absolute_path = dest_path.to_str().unwrap().to_string();
    Ok(absolute_path)
}