use rust_decimal::Decimal;
use sea_orm::{prelude::*, FromQueryResult};
use serde::{Deserialize, Serialize};

// 1. Product Response DTO (SQL Join Result & API Output)
#[derive(Debug, Clone, FromQueryResult, Serialize, Deserialize)]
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
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,

    // Entity IDs
    pub brand_id: Option<i32>,
    pub company_id: Option<i32>,
    pub category_id: Option<i32>,

    // Joined Entity Names
    pub brand_name: Option<String>,
    pub company_name: Option<String>,
    pub category_name: Option<String>,
}

// 2. Create Product DTO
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

// 3. Update Product DTO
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

// 4. Product Filter DTO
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