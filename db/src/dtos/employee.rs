use sea_orm::{prelude::*, FromQueryResult};
use serde::{Deserialize, Serialize};

// 1. Employee Response DTO (SQL Join Result & API Output)
#[derive(Debug, Clone, FromQueryResult, Serialize, Deserialize)]
pub struct EmployeeResponseDto {
    pub id: i32,
    pub company_id: i32,      // ✅ Add kiya (Required)
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,

    // Joined fields
    pub role_name: Option<String>,
    pub company_name: Option<String>, // ✅ Add kiya (Company Name ke liye)
}

// 2. Create Employee DTO
#[derive(Debug, Deserialize)]
pub struct CreateEmployeeDto {
    pub company_id: i32,      // ✅ Add kiya (Required)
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
    pub company_id: i32,      // ✅ Add kiya (Required)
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
    pub search: Option<String>,
    pub company_id: Option<i32>,       // ✅ Add kiya
    pub company_ids: Option<Vec<i32>>, // ✅ Add kiya
    pub role_id: Option<i32>,
    pub role_ids: Option<Vec<i32>>,
    pub is_active: Option<bool>,
}