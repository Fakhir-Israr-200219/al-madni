use sea_orm::{prelude::*, FromQueryResult};
use serde::{Deserialize, Serialize};

// 1. Response DTO (SQL Join Result)
#[derive(Debug, Serialize, FromQueryResult)]
pub struct CustomerResponseDto {
    pub id: i32,
    pub name: String,
    pub phone: Option<String>,
    pub whatsapp_number: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub area: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub employee_id: Option<i32>,
    pub is_active: bool,
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,
    pub employee_name: Option<String>,
}

// 2. Create DTO (Merged CreateCustomerDto & CreateCustomerInput)
#[derive(Debug, Deserialize)]
pub struct CreateCustomerDto {
    pub name: String,
    pub phone: Option<String>,
    pub whatsapp_number: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub area: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub employee_id: Option<i32>,
    pub is_active: Option<bool>,
}

// 3. Update DTO
#[derive(Debug, Deserialize)]
pub struct UpdateCustomerDto {
    pub id: i32,
    pub name: String,
    pub phone: Option<String>,
    pub whatsapp_number: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub area: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub employee_id: Option<i32>,
    pub is_active: Option<bool>,
}

// 4. Filter DTO
#[derive(Debug, Deserialize, Default)]
pub struct CustomerFilterDto {
    pub search: Option<String>,
    pub name: Option<String>,
    pub phone: Option<String>,
    pub whatsapp_number: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub area: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub employee_id: Option<i32>,
    pub employee_ids: Option<Vec<i32>>,
    pub is_active: Option<bool>,
}