use serde::{Deserialize, Serialize};
use crate::entities::role::Model as RoleModel;

// 1. Create Role DTO
#[derive(Debug, Deserialize)]
pub struct CreateRoleDto {
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

// 2. Update Role DTO
#[derive(Debug, Deserialize)]
pub struct UpdateRoleDto {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

// 3. Filter / Query DTO
#[derive(Debug, Deserialize, Default)]
pub struct RoleFilterDto {
    pub search: Option<String>,    // Name ya Description search ke liye
    pub is_active: Option<bool>,   // Active/Inactive filter
}

// 4. Role Response DTO
#[derive(Debug, Serialize, Clone)]
pub struct RoleResponseDto {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: bool,
    pub created_at: String,
    pub updated_at: Option<String>,
}

// RoleModel se Response DTO me automatic conversion logic
impl From<RoleModel> for RoleResponseDto {
    fn from(model: RoleModel) -> Self {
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