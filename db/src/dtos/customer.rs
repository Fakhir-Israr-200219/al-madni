use serde::{Deserialize, Serialize};

// 1. Create Customer DTO (Frontend -> Service)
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

// 2. Update Customer DTO (Frontend -> Service)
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

// 3. Customer Filter / Query DTO (Har Field Ke Liye Filtering)
#[derive(Debug, Deserialize, Default)]
pub struct CustomerFilterDto {
    pub search: Option<String>,          // General search across text fields
    pub name: Option<String>,
    pub phone: Option<String>,
    pub whatsapp_number: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub area: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub employee_id: Option<i32>,        // Single employee ID filter
    pub employee_ids: Option<Vec<i32>>,  // Multiple employee IDs filter
    pub is_active: Option<bool>,
}