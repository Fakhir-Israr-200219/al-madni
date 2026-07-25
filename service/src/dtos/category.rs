use serde::{Deserialize, Serialize};

// 1. Create Category DTO
#[derive(Debug, Deserialize)]
pub struct CreateCategoryDto {
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

// 2. Update Category DTO
#[derive(Debug, Deserialize)]
pub struct UpdateCategoryDto {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

// 3. Category Filter DTO
#[derive(Debug, Deserialize, Default)]
pub struct CategoryFilterDto {
    pub search: Option<String>,    // Name ya description search
    pub is_active: Option<bool>,   // Active / Inactive filter
}

// 4. Category Response DTO (agar UI/Tauri command ke liye clean format chahiye)
#[derive(Debug, Serialize)]
pub struct CategoryResponseDto {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: bool,
    pub created_at: String,
    pub updated_at: Option<String>,
}