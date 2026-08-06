use rust_decimal::Decimal;
use sea_orm::FromQueryResult;
use serde::{Deserialize, Serialize};

// --- Request DTOs ---

#[derive(Debug, Serialize, Deserialize)]
pub struct CreateCreditDto {
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub invoice_id: i32,
    pub total_invoice_amount: Decimal,
    pub balance: Decimal,
    pub current_paid_amount: Decimal,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateCreditDto {
    pub id: i32,
    pub customer_id: Option<i32>,
    pub employee_id: Option<i32>,
    pub balance: Option<Decimal>,
    pub current_paid_amount: Option<Decimal>,
}

// --- Response DTOs ---

#[derive(Debug, Serialize, Deserialize)]
pub struct CreditResponseDto {
    pub id: i32,
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub invoice_id: i32,
    pub total_invoice_amount: Decimal,
    pub balance: Decimal,
    pub current_paid_amount: Decimal,
    pub created_at: String,
    pub updated_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, FromQueryResult)]
pub struct CreditWithDetailsDto {
    pub id: i32,
    pub customer_id: Option<i32>,
    pub employee_id: i32,
    pub invoice_id: i32,
    pub total_invoice_amount: Decimal,
    pub balance: Decimal,
    pub current_paid_amount: Decimal,
    pub created_at: chrono::NaiveDateTime,
    pub updated_at: Option<chrono::NaiveDateTime>,
    pub customer_name: Option<String>,
    pub employee_name: String,
    pub invoice_number: String,
}