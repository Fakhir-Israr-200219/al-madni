use sea_orm::FromQueryResult;
use sea_orm::prelude::{DateTime, Decimal};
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
    pub company_id: i32, // ✅ Add kiya
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub total_amount: Decimal,
    pub discount_amount: Option<Decimal>,
    pub tax_amount: Option<Decimal>,
    pub grand_total: Decimal,
    pub due_amount: Option<Decimal>,
    pub status: String,
    pub items: Option<Vec<InvoiceItemInputDto>>,
    pub created_at: Option<String>,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct UpdateInvoiceDto {
    pub id: i32,
    pub invoice_number: String,
    pub company_id: i32, // ✅ Add kiya
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub total_amount: Decimal,
    pub discount_amount: Option<Decimal>,
    pub tax_amount: Option<Decimal>,
    pub grand_total: Decimal,
    pub due_amount: Option<Decimal>,
    pub status: String,
    pub created_at: Option<String>,
    pub items: Option<Vec<InvoiceItemInputDto>>,
}

// --- Invoice Query & Response DTOs ---

#[derive(Debug, Serialize, Deserialize, FromQueryResult)]
pub struct InvoiceResponseDto {
    pub id: i32,
    pub invoice_number: String,
    pub company_id: i32, // ✅ Add kiya
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub total_amount: Decimal,
    pub discount_amount: Decimal,
    pub tax_amount: Decimal,
    pub grand_total: Decimal,
    pub due_amount: Decimal,
    pub status: String,
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,
    pub customer_name: Option<String>,
    pub employee_name: Option<String>,
    pub company_name: Option<String>, // ✅ Add kiya (taake frontend pe dikh sake)
}

#[derive(Debug, Serialize, Deserialize)]
pub struct InvoiceWithItemsResponseDto {
    #[serde(flatten)]
    pub invoice: InvoiceResponseDto,
    pub items: Vec<InvoiceItemModel>,
}

#[derive(Debug, Deserialize, Default)]
pub struct InvoiceFilterDto {
    pub search: Option<String>,
    pub invoice_number: Option<String>,
    pub company_id: Option<i32>,      // ✅ Add kiya (Filter ke liye)
    pub company_ids: Option<Vec<i32>>, // ✅ Add kiya (Filter ke liye)
    pub customer_id: Option<i32>,
    pub customer_ids: Option<Vec<i32>>,
    pub employee_id: Option<i32>,
    pub employee_ids: Option<Vec<i32>>,
    pub status: Option<String>,
    pub min_grand_total: Option<Decimal>,
    pub max_grand_total: Option<Decimal>,
    pub date_from: Option<String>, // Format: "YYYY-MM-DD"
    pub date_to: Option<String>,
}

// ... InvoiceFilterDto same rahega

// ✅ Print Batch DTO
#[derive(Debug, Serialize, Deserialize)]
pub struct PrintBatchResponseDto {
    pub invoices: Vec<InvoiceWithItemsResponseDto>,
    pub total_items: usize,
    pub suggested_paper_size: String, // "a4" ya "a5"
}