use sea_orm::prelude::{DateTime, Decimal};
use sea_orm::FromQueryResult;
use serde::{Deserialize, Serialize};

use crate::entities::invoice_item::Model as InvoiceItemModel;

// --- Line Item DTOs ---

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct InvoiceItemInputDto {
    pub product_id: i32,
    pub quantity: i32,
    pub unit_price: Decimal,
    pub discount_percentage: Option<Decimal>,
    pub manual_discount: Option<Decimal>,
    pub total_discount: Option<Decimal>,
    pub subtotal: Decimal,
}

// --- Invoice Command DTOs ---

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct CreateInvoiceDto {
    pub invoice_number: String,
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub total_amount: Decimal,
    pub discount_amount: Option<Decimal>,
    pub tax_amount: Option<Decimal>,
    pub grand_total: Decimal,
    pub paid_amount: Decimal,
    pub due_amount: Option<Decimal>,
    pub payment_method: String,
    pub status: String,
    pub items: Option<Vec<InvoiceItemInputDto>>,
    pub created_at: Option<String>,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct UpdateInvoiceDto {
    pub id: i32,
    pub invoice_number: String,
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub total_amount: Decimal,
    pub discount_amount: Option<Decimal>,
    pub tax_amount: Option<Decimal>,
    pub grand_total: Decimal,
    pub paid_amount: Decimal,
    pub due_amount: Option<Decimal>,
    pub payment_method: String,
    pub status: String,
     pub created_at: Option<String>,
}

// --- Invoice Query & Response DTOs ---

#[derive(Debug, Serialize, Deserialize, FromQueryResult)]
pub struct InvoiceResponseDto {
    pub id: i32,
    pub invoice_number: String,
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub total_amount: Decimal,
    pub discount_amount: Decimal,
    pub tax_amount: Decimal,
    pub grand_total: Decimal,
    pub paid_amount: Decimal,
    pub due_amount: Decimal,
    pub payment_method: String,
    pub status: String,
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,
    pub customer_name: Option<String>,
    pub employee_name: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct InvoiceWithItemsResponseDto {
    #[serde(flatten)]
    pub invoice: InvoiceResponseDto,
    pub items: Vec<InvoiceItemModel>,
}

#[derive(Debug, Deserialize, Default)]
pub struct InvoiceFilterDto {
    pub search: Option<String>,
    pub invoice_number: Option<String>,
    pub customer_id: Option<i32>,
    pub customer_ids: Option<Vec<i32>>,
    pub employee_id: Option<i32>,
    pub employee_ids: Option<Vec<i32>>,
    pub payment_method: Option<String>,
    pub status: Option<String>,
    pub min_grand_total: Option<Decimal>,
    pub max_grand_total: Option<Decimal>,
    pub date_from: Option<String>,   // Format: "YYYY-MM-DD"
    pub date_to: Option<String>,  
}