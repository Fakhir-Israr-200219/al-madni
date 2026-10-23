use sea_orm::{
    ActiveValue, ColumnTrait, DatabaseConnection, DeleteResult, EntityTrait,
    QueryFilter, QueryOrder, Set, prelude::*, sqlx::types::chrono,
};

use crate::dtos::payment::{CreatePaymentDto, UpdatePaymentDto};
use crate::entities::payment::{
    ActiveModel, Column as PaymentColumn, Entity as Payment, Model as PaymentModel,
};

pub struct PaymentRepository {
    db: DatabaseConnection,
}

impl PaymentRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    pub fn get_db(&self) -> &DatabaseConnection {
        &self.db
    }

    // CREATE
    pub async fn create<C>(&self, db: &C, dto: CreatePaymentDto) -> Result<PaymentModel, DbErr>
    where
        C: ConnectionTrait,
    {
        let payment_date = chrono::NaiveDate::parse_from_str(&dto.payment_date, "%Y-%m-%d")
            .map_err(|_| {
                DbErr::Custom("Invalid payment_date format (expected YYYY-MM-DD)".into())
            })?;

        let active_model = ActiveModel {
            id: ActiveValue::NotSet,
            invoice_id: Set(dto.invoice_id),
            customer_id: Set(dto.customer_id),
            employee_id: Set(dto.employee_id),
            amount: Set(dto.amount),
            payment_method: Set(dto.payment_method),
            payment_date: Set(payment_date),
            note: Set(dto.note),
            created_at: Set(chrono::Utc::now().naive_utc()),
            updated_at: ActiveValue::NotSet,
        };

        active_model.insert(db).await
    }

    // READ ALL (basic)
    pub async fn get_all(&self) -> Result<Vec<PaymentModel>, DbErr> {
        Payment::find()
            .order_by_desc(PaymentColumn::PaymentDate)
            .order_by_desc(PaymentColumn::Id)
            .all(&self.db)
            .await
    }

    // READ BY ID
    pub async fn get_by_id(&self, id: i32) -> Result<Option<PaymentModel>, DbErr> {
        Payment::find_by_id(id).one(&self.db).await
    }

    // READ BY INVOICE ID
    pub async fn get_by_invoice_id(&self, invoice_id: i32) -> Result<Vec<PaymentModel>, DbErr> {
        Payment::find()
            .filter(PaymentColumn::InvoiceId.eq(invoice_id))
            .order_by_desc(PaymentColumn::PaymentDate)
            .order_by_desc(PaymentColumn::Id)
            .all(&self.db)
            .await
    }

    // READ BY CUSTOMER ID
    pub async fn get_by_customer_id(&self, customer_id: i32) -> Result<Vec<PaymentModel>, DbErr> {
        Payment::find()
            .filter(PaymentColumn::CustomerId.eq(customer_id))
            .order_by_desc(PaymentColumn::PaymentDate)
            .order_by_desc(PaymentColumn::Id)
            .all(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, dto: UpdatePaymentDto) -> Result<PaymentModel, DbErr> {
        let payment: Option<ActiveModel> = Payment::find_by_id(dto.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match payment {
            Some(mut db_payment) => {
                if let Some(amount) = dto.amount {
                    db_payment.amount = Set(amount);
                }
                if let Some(method) = dto.payment_method {
                    db_payment.payment_method = Set(method);
                }
                if let Some(date_str) = dto.payment_date {
                    let parsed = chrono::NaiveDate::parse_from_str(&date_str, "%Y-%m-%d")
                        .map_err(|_| DbErr::Custom("Invalid payment_date format".into()))?;
                    db_payment.payment_date = Set(parsed);
                }
                if let Some(note) = dto.note {
                    db_payment.note = Set(Some(note));
                }

                db_payment.updated_at = Set(Some(chrono::Utc::now().naive_utc()));
                db_payment.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Payment not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Payment::delete_by_id(id).exec(&self.db).await
    }

    pub async fn delete_by_invoice_id(&self, invoice_id: i32) -> Result<DeleteResult, DbErr> {
        Payment::delete_many()
            .filter(PaymentColumn::InvoiceId.eq(invoice_id))
            .exec(&self.db)
            .await
    }

    pub async fn delete_by_customer_id(&self, customer_id: i32) -> Result<DeleteResult, DbErr> {
        Payment::delete_many()
            .filter(PaymentColumn::CustomerId.eq(customer_id))
            .exec(&self.db)
            .await
    }
    
}