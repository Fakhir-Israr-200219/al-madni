use serde::{Deserialize, Serialize};

// 1. Create Role DTO (Frontend -> Service -> Repo)
#[derive(Debug, Deserialize)]
pub struct CreateRoleDto {
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

// 2. Update Role DTO (Frontend -> Service -> Repo)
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

// 4. Role Response DTO (Service -> Frontend / Tauri Cmd)
#[derive(Debug, Serialize)]
pub struct RoleResponseDto {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: bool,
    pub created_at: String,
    pub updated_at: Option<String>,
}