use sea_orm::prelude::Decimal;
use serde::{Deserialize, Serialize};
use crate::entities::invoice_item::Model as InvoiceItemModel;
use crate::repositories::invoice_repo::InvoiceResponseDto;

// 1. Line Item Input DTO (Invoice create karte waqt items lene ke liye)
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

// 2. Create Invoice DTO (With Optional Line Items)
#[derive(Debug, Deserialize)]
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
    pub items: Option<Vec<InvoiceItemInputDto>>, // Items list pass kar sakte hain
}

// 3. Update Invoice DTO
#[derive(Debug, Deserialize)]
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
}

// 4. Invoice Response With Line Items Combined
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
    pub customer_id: Option<i32>,         // Single customer filter
    pub customer_ids: Option<Vec<i32>>,   // Multiple customers filter
    pub employee_id: Option<i32>,         // Single employee filter
    pub employee_ids: Option<Vec<i32>>,   // Multiple employees filter
    pub payment_method: Option<String>,
    pub status: Option<String>,
    pub min_grand_total: Option<Decimal>,
    pub max_grand_total: Option<Decimal>,
}