use serde::{Deserialize, Serialize};

// 1. Create Employee DTO (Frontend -> Service)
#[derive(Debug, Deserialize)]
pub struct CreateEmployeeDto {
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: Option<bool>,
}

// 2. Update Employee DTO (Frontend -> Service)
#[derive(Debug, Deserialize)]
pub struct UpdateEmployeeDto {
    pub id: i32,
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: Option<bool>,
}

// 3. Employee Filter / Query DTO
#[derive(Debug, Deserialize, Default)]
pub struct EmployeeFilterDto {
    pub search: Option<String>,       // Name, Email, ya Phone search
    pub role_id: Option<i32>,         // Single role-based filtering
    pub role_ids: Option<Vec<i32>>,   // Multiple roles-based filtering
    pub is_active: Option<bool>,      // Active/Inactive filter
}

// 4. Employee Response DTO (Service -> Frontend / Tauri Cmd)
#[derive(Debug, Serialize)]
pub struct EmployeeResponseDto {
    pub id: i32,
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: bool,
    pub created_at: String,
    pub updated_at: Option<String>,
    pub role_name: Option<String>,
}