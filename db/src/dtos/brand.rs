use serde::{Deserialize, Serialize};
use sea_orm::sqlx::types::chrono::NaiveDateTime;
// 1. Create Input DTO
#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct CreateBrandInput {
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
    pub company_id: i32,
}

// 2. Update Input DTO
#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct UpdateBrandInput {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
    pub company_id: i32,
}

// 3. Get All Brands Filter DTO
#[derive(Debug, Deserialize, Serialize, Default, Clone)]
pub struct BrandFilterInput {
    pub search: Option<String>,      // Name ya description match karne ke liye
    pub is_active: Option<bool>,     // Active / Inactive brands filter
    pub company_id: Option<i32>,    // Specific company ke brands filter
}


#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct BrandWithCompanyDto {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: bool,
    pub company_id: i32,
    pub company_name: Option<String>,
    pub created_at: NaiveDateTime,
    pub updated_at: Option<NaiveDateTime>,
}