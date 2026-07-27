use serde::{Deserialize, Serialize};
use crate::entities::category::Model as CategoryModel;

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

// 4. Category Response DTO
#[derive(Debug, Serialize, Clone)]
pub struct CategoryResponseDto {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: bool,
    pub created_at: String,
    pub updated_at: Option<String>,
}

// Automatic conversion from CategoryModel to Response DTO
impl From<CategoryModel> for CategoryResponseDto {
    fn from(model: CategoryModel) -> Self {
        Self {
            id: model.id,
            name: model.name,
            description: model.description,
            is_active: model.is_active,
            created_at: model.created_at.to_string(),
            updated_at: model.updated_at.map(|dt| dt.to_string()),
        }
    }
}