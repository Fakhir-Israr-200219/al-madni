use sea_orm::QueryOrder;
use sea_orm::prelude::Decimal;
use sea_orm::{
    ActiveValue, DatabaseConnection, DeleteResult, QuerySelect, Set, prelude::*,
    sqlx::types::chrono,
};

use crate::dtos::invoice::{CreateInvoiceDto, InvoiceResponseDto, UpdateInvoiceDto};
use crate::entities::company::{Column as CompanyColumn, Entity as CompanyEntity}; // ✅ Company import
use crate::entities::customer::{Column as CustomerColumn, Entity as CustomerEntity};
use crate::entities::employee::{Column as EmployeeColumn, Entity as EmployeeEntity};
use crate::entities::invoice::{
    ActiveModel, Column as InvoiceColumn, Entity as Invoice, Model as InvoiceModel,
};

pub struct InvoiceRepository {
    db: DatabaseConnection,
}

impl InvoiceRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    pub fn get_db(&self) -> &DatabaseConnection {
        &self.db
    }

    // CREATE
    pub async fn create<C>(&self, db: &C, dto: CreateInvoiceDto) -> Result<InvoiceModel, DbErr>
    where
        C: ConnectionTrait,
    {
        // ✅ created_at ko DTO se parse karo
        let created_at = match dto.created_at.as_deref() {
            Some(s) if !s.trim().is_empty() => {
                match chrono::NaiveDate::parse_from_str(s.trim(), "%Y-%m-%d") {
                    Ok(d) => d.and_hms_opt(0, 0, 0).unwrap(),
                    Err(_) => chrono::Utc::now().naive_utc(), // fallback
                }
            }
            _ => chrono::Utc::now().naive_utc(),
        };

        let new_invoice = ActiveModel {
            id: ActiveValue::NotSet,
            invoice_number: Set(dto.invoice_number),
            company_id: Set(dto.company_id),
            customer_id: Set(dto.customer_id),
            employee_id: Set(dto.employee_id),
            total_amount: Set(dto.total_amount),
            discount_amount: Set(dto.discount_amount.unwrap_or(Decimal::ZERO)),
            tax_amount: Set(dto.tax_amount.unwrap_or(Decimal::ZERO)),
            grand_total: Set(dto.grand_total),
            due_amount: Set(dto.due_amount.unwrap_or(Decimal::ZERO)),
            status: Set(dto.status),
            created_at: Set(created_at), // ✅ ab DTO ki date use hogi
            updated_at: ActiveValue::NotSet,
        };

        new_invoice.insert(db).await
    }

    // READ ALL
    pub async fn get_all(&self) -> Result<Vec<InvoiceResponseDto>, DbErr> {
        Invoice::find()
            .left_join(CustomerEntity)
            .left_join(EmployeeEntity)
            .left_join(CompanyEntity) // ✅ Company join
            .column_as(CustomerColumn::Name, "customer_name")
            .column_as(EmployeeColumn::Name, "employee_name")
            .column_as(CompanyColumn::Name, "company_name") // ✅ Company name fetch
            .order_by_desc(InvoiceColumn::Id)
            .into_model::<InvoiceResponseDto>()
            .all(&self.db)
            .await
    }

    pub async fn get_by_id(&self, id: i32) -> Result<Option<InvoiceResponseDto>, DbErr> {
        Invoice::find_by_id(id)
            .left_join(CustomerEntity)
            .left_join(EmployeeEntity)
            .left_join(CompanyEntity) // ✅ Company join
            .column_as(CustomerColumn::Name, "customer_name")
            .column_as(EmployeeColumn::Name, "employee_name")
            .column_as(CompanyColumn::Name, "company_name") // ✅ Company name fetch
            .into_model::<InvoiceResponseDto>()
            .one(&self.db)
            .await
    }

    pub async fn get_by_invoice_number(
        &self,
        invoice_number: &str,
    ) -> Result<Option<InvoiceResponseDto>, DbErr> {
        Invoice::find()
            .filter(InvoiceColumn::InvoiceNumber.eq(invoice_number))
            .left_join(CustomerEntity)
            .left_join(EmployeeEntity)
            .left_join(CompanyEntity) // ✅ Company join
            .column_as(CustomerColumn::Name, "customer_name")
            .column_as(EmployeeColumn::Name, "employee_name")
            .column_as(CompanyColumn::Name, "company_name") // ✅ Company name fetch
            .into_model::<InvoiceResponseDto>()
            .one(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, dto: UpdateInvoiceDto) -> Result<InvoiceModel, DbErr> {
        let invoice: Option<ActiveModel> = Invoice::find_by_id(dto.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match invoice {
            Some(mut db_invoice) => {
                db_invoice.invoice_number = Set(dto.invoice_number);
                db_invoice.company_id = Set(dto.company_id);
                db_invoice.customer_id = Set(dto.customer_id);
                db_invoice.employee_id = Set(dto.employee_id);
                db_invoice.total_amount = Set(dto.total_amount);
                db_invoice.discount_amount = Set(dto.discount_amount.unwrap_or(Decimal::ZERO));
                db_invoice.tax_amount = Set(dto.tax_amount.unwrap_or(Decimal::ZERO));
                db_invoice.grand_total = Set(dto.grand_total);
                db_invoice.due_amount = Set(dto.due_amount.unwrap_or(Decimal::ZERO));
                db_invoice.status = Set(dto.status);

                // ✅ created_at — sirf tab set karo jab frontend ne bheji ho
                if let Some(ref s) = dto.created_at {
                    if !s.trim().is_empty() {
                        if let Ok(d) = chrono::NaiveDate::parse_from_str(s.trim(), "%Y-%m-%d") {
                            db_invoice.created_at = Set(d.and_hms_opt(0, 0, 0).unwrap());
                        }
                        // parse fail → NotSet (purani preserve)
                    }
                }
                // dto.created_at = None → NotSet → purani preserve ✅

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
