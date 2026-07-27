use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};

// 1. Create Product DTO
#[derive(Debug, Deserialize)]
pub struct CreateProductDto {
    pub name: String,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub description: Option<String>,
    pub cost_price: Decimal,
    pub selling_price: Decimal,
    pub quantity: Decimal,
    pub min_stock_alert: Option<i32>,
    pub unit: Option<String>,
    pub image_url: Option<String>,
    pub is_active: Option<bool>,
    pub brand_id: Option<i32>,
    pub company_id: Option<i32>,
    pub category_id: Option<i32>,
}

// 2. Update Product DTO
#[derive(Debug, Deserialize)]
pub struct UpdateProductDto {
    pub id: i32,
    pub name: String,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub description: Option<String>,
    pub cost_price: Decimal,
    pub selling_price: Decimal,
    pub quantity: Decimal,
    pub min_stock_alert: Option<i32>,
    pub unit: Option<String>,
    pub image_url: Option<String>,
    pub is_active: Option<bool>,
    pub brand_id: Option<i32>,
    pub company_id: Option<i32>,
    pub category_id: Option<i32>,
}

// 3. Exact Filter Fields Specified by You
#[derive(Debug, Deserialize, Default)]
pub struct ProductFilterDto {
    pub name: Option<String>,
    pub sku: Option<String>,
    pub is_active: Option<bool>,
    pub company_id: Option<i32>,
    pub brand_id: Option<i32>,
    pub category_id: Option<i32>,
    pub company_ids: Option<Vec<i32>>,
    pub brand_ids: Option<Vec<i32>>,
    pub category_ids: Option<Vec<i32>>,
}

// 4. Clean Response DTO (if needed for API/Tauri boundary)
#[derive(Debug, Serialize)]
pub struct ProductResponseDto {
    pub id: i32,
    pub name: String,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub description: Option<String>,
    pub cost_price: Decimal,
    pub selling_price: Decimal,
    pub quantity: Decimal,
    pub min_stock_alert: Option<i32>,
    pub unit: Option<String>,
    pub image_url: Option<String>,
    pub is_active: bool,
    
    // IDs as optional
    pub brand_id: Option<i32>,
    pub company_id: Option<i32>,
    pub category_id: Option<i32>,
    
    // Naye Name Fields:
    pub brand_name: Option<String>,
    pub company_name: Option<String>,
    pub category_name: Option<String>,
    
    pub created_at: String,
    pub updated_at: Option<String>,
}