use sea_orm::{prelude::*, FromQueryResult};
use serde::{Deserialize, Serialize};

// 1. Employee Response DTO (SQL Join Result & API Output)
#[derive(Debug, Clone, FromQueryResult, Serialize, Deserialize)]
pub struct EmployeeResponseDto {
    pub id: i32,
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,

    // Role table se joined field
    pub role_name: Option<String>,
}

// 2. Create Employee DTO
#[derive(Debug, Deserialize)]
pub struct CreateEmployeeDto {
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: Option<bool>,
}

// 3. Update Employee DTO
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

// 4. Employee Filter / Query DTO
#[derive(Debug, Deserialize, Default)]
pub struct EmployeeFilterDto {
    pub search: Option<String>,     // Name, Email, ya Phone search
    pub role_id: Option<i32>,       // Single role-based filtering
    pub role_ids: Option<Vec<i32>>, // Multiple roles-based filtering
    pub is_active: Option<bool>,    // Active/Inactive filter
}