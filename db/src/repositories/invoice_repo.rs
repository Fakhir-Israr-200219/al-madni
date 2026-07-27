use sea_orm::{prelude::*, sqlx::types::chrono, *};
use sea_orm::prelude::Decimal;
use serde::{Deserialize, Serialize};

use crate::entities::invoice::{
    ActiveModel, Column as InvoiceColumn, Entity as Invoice, Model as InvoiceModel,
};
use crate::entities::customer::{Column as CustomerColumn, Entity as CustomerEntity};
use crate::entities::employee::{Column as EmployeeColumn, Entity as EmployeeEntity};

// 1. Response DTO (Joined Data with Customer Name & Employee Name)
#[derive(Debug, Serialize, FromQueryResult)]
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
    pub customer_name: Option<String>, // Left Join Customer
    pub employee_name: Option<String>, // Left Join Employee
}

// 2. Create Invoice Input DTO
#[derive(Deserialize)]
pub struct CreateInvoiceInput {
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

// 3. Update Invoice Input DTO
#[derive(Deserialize)]
pub struct UpdateInvoiceInput {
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

pub struct InvoiceRepository {
    db: DatabaseConnection,
}

impl InvoiceRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE
    pub async fn create(&self, input: CreateInvoiceInput) -> Result<InvoiceModel, DbErr> {
        let new_invoice = ActiveModel {
            id: ActiveValue::NotSet,
            invoice_number: Set(input.invoice_number),
            customer_id: Set(input.customer_id),
            employee_id: Set(input.employee_id),
            total_amount: Set(input.total_amount),
            discount_amount: Set(input.discount_amount.unwrap_or(Decimal::ZERO)),
            tax_amount: Set(input.tax_amount.unwrap_or(Decimal::ZERO)),
            grand_total: Set(input.grand_total),
            paid_amount: Set(input.paid_amount),
            due_amount: Set(input.due_amount.unwrap_or(Decimal::ZERO)),
            payment_method: Set(input.payment_method),
            status: Set(input.status),
            created_at: ActiveValue::NotSet,
            updated_at: ActiveValue::NotSet,
        };

        new_invoice.insert(&self.db).await
    }

    // READ (Get All - Left Join with Customer & Employee)
    pub async fn get_all(&self) -> Result<Vec<InvoiceResponseDto>, DbErr> {
        Invoice::find()
            .left_join(CustomerEntity)
            .left_join(EmployeeEntity)
            .column_as(CustomerColumn::Name, "customer_name")
            .column_as(EmployeeColumn::Name, "employee_name")
            .into_model::<InvoiceResponseDto>()
            .all(&self.db)
            .await
    }

    // READ (Get By ID - Left Join with Customer & Employee)
    pub async fn get_by_id(&self, id: i32) -> Result<Option<InvoiceResponseDto>, DbErr> {
        Invoice::find_by_id(id)
            .left_join(CustomerEntity)
            .left_join(EmployeeEntity)
            .column_as(CustomerColumn::Name, "customer_name")
            .column_as(EmployeeColumn::Name, "employee_name")
            .into_model::<InvoiceResponseDto>()
            .one(&self.db)
            .await
    }

    // READ (Get By Invoice Number - Left Join with Customer & Employee)
    pub async fn get_by_invoice_number(&self, invoice_number: &str) -> Result<Option<InvoiceResponseDto>, DbErr> {
        Invoice::find()
            .filter(InvoiceColumn::InvoiceNumber.eq(invoice_number))
            .left_join(CustomerEntity)
            .left_join(EmployeeEntity)
            .column_as(CustomerColumn::Name, "customer_name")
            .column_as(EmployeeColumn::Name, "employee_name")
            .into_model::<InvoiceResponseDto>()
            .one(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateInvoiceInput) -> Result<InvoiceModel, DbErr> {
        let invoice: Option<ActiveModel> = Invoice::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match invoice {
            Some(mut db_invoice) => {
                db_invoice.invoice_number = Set(input.invoice_number);
                db_invoice.customer_id = Set(input.customer_id);
                db_invoice.employee_id = Set(input.employee_id);
                db_invoice.total_amount = Set(input.total_amount);
                db_invoice.discount_amount = Set(input.discount_amount.unwrap_or(Decimal::ZERO));
                db_invoice.tax_amount = Set(input.tax_amount.unwrap_or(Decimal::ZERO));
                db_invoice.grand_total = Set(input.grand_total);
                db_invoice.paid_amount = Set(input.paid_amount);
                db_invoice.due_amount = Set(input.due_amount.unwrap_or(Decimal::ZERO));
                db_invoice.payment_method = Set(input.payment_method);
                db_invoice.status = Set(input.status);
                db_invoice.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_invoice.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Invoice not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Invoice::delete_by_id(id).exec(&self.db).await
    }
}