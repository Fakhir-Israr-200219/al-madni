use rust_decimal::Decimal;
use sea_orm::FromQueryResult;
use serde::{Deserialize, Serialize};

// --- Request DTOs ---

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CreatePaymentDto {
    pub invoice_id: i32,
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub amount: Decimal,
    pub payment_method: String,
    pub payment_date: String,   // "YYYY-MM-DD" format
    pub note: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UpdatePaymentDto {
    pub id: i32,
    pub amount: Option<Decimal>,
    pub payment_method: Option<String>,
    pub payment_date: Option<String>,   // "YYYY-MM-DD"
    pub note: Option<String>,
}

// --- Response DTOs ---

#[derive(Debug, Serialize, Deserialize, FromQueryResult)]
pub struct PaymentResponseDto {
    pub id: i32,
    pub invoice_id: i32,
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub amount: Decimal,
    pub payment_method: String,
    pub payment_date: chrono::NaiveDate,
    pub note: Option<String>,
    pub created_at: chrono::NaiveDateTime,
    pub updated_at: Option<chrono::NaiveDateTime>,
    // joins (optional — agar repo join kare)
    pub customer_name: Option<String>,
    pub employee_name: Option<String>,
    pub invoice_number: Option<String>,
}
#[derive(Debug, Deserialize, Default)]
pub struct PaymentFilterDto {
    pub search: Option<String>,              // invoice_number / customer_name / employee_name / note
    pub invoice_id: Option<i32>,
    pub customer_id: Option<i32>,
    pub customer_ids: Option<Vec<i32>>,
    pub employee_id: Option<i32>,
    pub employee_ids: Option<Vec<i32>>,
    pub payment_method: Option<String>,
    pub payment_methods: Option<Vec<String>>,
    pub min_amount: Option<Decimal>,
    pub max_amount: Option<Decimal>,
    pub date_from: Option<String>,           // "YYYY-MM-DD"
    pub date_to: Option<String>,
}