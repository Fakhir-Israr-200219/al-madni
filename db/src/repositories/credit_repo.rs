use sea_orm::{
    ActiveValue, ColumnTrait, DatabaseConnection, DeleteResult, EntityTrait, QueryFilter,
    QuerySelect, Set, prelude::*, sqlx::types::chrono,
};

use crate::dtos::credit::{CreateCreditDto, CreditWithDetailsDto, UpdateCreditDto};
use crate::entities::credit::{
    ActiveModel, Column as CreditColumn, Entity as Credit, Model as CreditModel,
};
use crate::entities::customer::{Column as CustomerColumn, Entity as CustomerEntity};
use crate::entities::employee::{Column as EmployeeColumn, Entity as EmployeeEntity};
use crate::entities::invoice::{Column as InvoiceColumn, Entity as InvoiceEntity};

pub struct CreditRepository {
    db: DatabaseConnection,
}

impl CreditRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    pub fn get_db(&self) -> &DatabaseConnection {
        &self.db
    }

    // CREATE
    pub async fn create<C>(&self, db: &C, dto: CreateCreditDto) -> Result<CreditModel, DbErr>
    where
        C: ConnectionTrait,
    {
        let active_model = ActiveModel {
            id: ActiveValue::NotSet,
            customer_id: Set(dto.customer_id),
            employee_id: Set(dto.employee_id),
            invoice_id: Set(dto.invoice_id),
            total_invoice_amount: Set(dto.total_invoice_amount),
            balance: Set(dto.balance),
            current_paid_amount: Set(dto.current_paid_amount),
            created_at: Set(chrono::Utc::now().naive_utc()),
            updated_at: ActiveValue::NotSet,
        };

        active_model.insert(db).await
    }

    // READ ALL WITH JOINS
    pub async fn get_all_with_details(&self) -> Result<Vec<CreditWithDetailsDto>, DbErr> {
        Credit::find()
            .left_join(CustomerEntity)
            .left_join(EmployeeEntity)
            .left_join(InvoiceEntity)
            .column_as(CustomerColumn::Name, "customer_name")
            .column_as(EmployeeColumn::Name, "employee_name")
            .column_as(InvoiceColumn::InvoiceNumber, "invoice_number")
            .into_model::<CreditWithDetailsDto>()
            .all(&self.db)
            .await
    }

    // READ BY ID WITH JOINS
    pub async fn get_by_id_with_details(
        &self,
        id: i32,
    ) -> Result<Option<CreditWithDetailsDto>, DbErr> {
        Credit::find_by_id(id)
            .left_join(CustomerEntity)
            .left_join(EmployeeEntity)
            .left_join(InvoiceEntity)
            .column_as(CustomerColumn::Name, "customer_name")
            .column_as(EmployeeColumn::Name, "employee_name")
            .column_as(InvoiceColumn::InvoiceNumber, "invoice_number")
            .into_model::<CreditWithDetailsDto>()
            .one(&self.db)
            .await
    }

    pub async fn get_by_id(&self, id: i32) -> Result<Option<CreditModel>, DbErr> {
        Credit::find_by_id(id).one(&self.db).await
    }

    pub async fn get_by_invoice_id(&self, invoice_id: i32) -> Result<Option<CreditModel>, DbErr> {
        Credit::find()
            .filter(CreditColumn::InvoiceId.eq(invoice_id))
            .one(&self.db)
            .await
    }

    pub async fn get_by_customer_id(&self, customer_id: i32) -> Result<Vec<CreditModel>, DbErr> {
        Credit::find()
            .filter(CreditColumn::CustomerId.eq(customer_id))
            .all(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, dto: UpdateCreditDto) -> Result<CreditModel, DbErr> {
        let credit: Option<ActiveModel> = Credit::find_by_id(dto.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match credit {
            Some(mut db_credit) => {
                if let Some(customer_id) = dto.customer_id {
                    db_credit.customer_id = Set(Some(customer_id));
                }
                if let Some(employee_id) = dto.employee_id {
                    db_credit.employee_id = Set(employee_id);
                }
                if let Some(balance) = dto.balance {
                    db_credit.balance = Set(balance);
                }
                if let Some(current_paid_amount) = dto.current_paid_amount {
                    db_credit.current_paid_amount = Set(current_paid_amount);
                }

                db_credit.updated_at = Set(Some(chrono::Utc::now().naive_utc()));
                db_credit.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Credit record not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Credit::delete_by_id(id).exec(&self.db).await
    }

    pub async fn delete_by_invoice_id(&self, invoice_id: i32) -> Result<DeleteResult, DbErr> {
        Credit::delete_many()
            .filter(CreditColumn::InvoiceId.eq(invoice_id))
            .exec(&self.db)
            .await
    }

    pub async fn delete_by_customer_id(&self, customer_id: i32) -> Result<DeleteResult, DbErr> {
        Credit::delete_many()
            .filter(CreditColumn::CustomerId.eq(customer_id))
            .exec(&self.db)
            .await
    }
}
