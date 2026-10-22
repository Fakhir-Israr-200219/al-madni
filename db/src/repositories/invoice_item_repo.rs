use sea_orm::{prelude::Decimal, *};
use serde::Deserialize;

use crate::entities::invoice_item::{
    ActiveModel, Entity as InvoiceItem, Model as InvoiceItemModel,
};

#[derive(Deserialize)]
pub struct CreateInvoiceItemInput {
    pub invoice_id: i32,
    pub product_id: i32,
    pub quantity: i32,
    pub unit_price: Decimal,
    pub discount_percentage: Option<Decimal>,
    pub manual_discount: Option<Decimal>,
    pub total_discount: Option<Decimal>,
    pub subtotal: Decimal,
}

#[derive(Deserialize)]
pub struct UpdateInvoiceItemInput {
    pub id: i32,
    pub invoice_id: i32,
    pub product_id: i32,
    pub quantity: i32,
    pub unit_price: Decimal,
    pub discount_percentage: Option<Decimal>,
    pub manual_discount: Option<Decimal>,
    pub total_discount: Option<Decimal>,
    pub subtotal: Decimal,
}

pub struct InvoiceItemRepository {
    db: DatabaseConnection,
}

impl InvoiceItemRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE (Single Item)
    pub async fn create(&self, input: CreateInvoiceItemInput) -> Result<InvoiceItemModel, DbErr> {
        let new_item = ActiveModel {
            id: ActiveValue::NotSet,
            invoice_id: Set(input.invoice_id),
            product_id: Set(input.product_id),
            quantity: Set(input.quantity),
            unit_price: Set(input.unit_price),
            discount_percentage: Set(input.discount_percentage),
            manual_discount: Set(input.manual_discount.unwrap_or(Decimal::ZERO)),
            total_discount: Set(input.total_discount.unwrap_or(Decimal::ZERO)),
            subtotal: Set(input.subtotal),
        };

        new_item.insert(&self.db).await
    }

    // CREATE MANY (Bulk Insert Items)
    pub async fn create_many(
        &self,
        inputs: Vec<CreateInvoiceItemInput>,
    ) -> Result<InsertResult<ActiveModel>, DbErr> {
        let items: Vec<ActiveModel> = inputs
            .into_iter()
            .map(|input| ActiveModel {
                id: ActiveValue::NotSet,
                invoice_id: Set(input.invoice_id),
                product_id: Set(input.product_id),
                quantity: Set(input.quantity),
                unit_price: Set(input.unit_price),
                discount_percentage: Set(input.discount_percentage),
                manual_discount: Set(input.manual_discount.unwrap_or(Decimal::ZERO)),
                total_discount: Set(input.total_discount.unwrap_or(Decimal::ZERO)),
                subtotal: Set(input.subtotal),
            })
            .collect();

        InvoiceItem::insert_many(items).exec(&self.db).await
    }

    // READ (Get Items By Invoice ID)
    pub async fn get_by_invoice_id(&self, invoice_id: i32) -> Result<Vec<InvoiceItemModel>, DbErr> {
        InvoiceItem::find()
            .filter(crate::entities::invoice_item::Column::InvoiceId.eq(invoice_id))
            .all(&self.db)
            .await
    }

    // READ (Get By ID)
    pub async fn get_by_id(&self, id: i32) -> Result<Option<InvoiceItemModel>, DbErr> {
        InvoiceItem::find_by_id(id).one(&self.db).await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateInvoiceItemInput) -> Result<InvoiceItemModel, DbErr> {
        let item: Option<ActiveModel> = InvoiceItem::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match item {
            Some(mut db_item) => {
                db_item.invoice_id = Set(input.invoice_id);
                db_item.product_id = Set(input.product_id);
                db_item.quantity = Set(input.quantity);
                db_item.unit_price = Set(input.unit_price);
                db_item.discount_percentage = Set(input.discount_percentage);
                db_item.manual_discount = Set(input.manual_discount.unwrap_or(Decimal::ZERO));
                db_item.total_discount = Set(input.total_discount.unwrap_or(Decimal::ZERO));
                db_item.subtotal = Set(input.subtotal);

                db_item.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("InvoiceItem not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        InvoiceItem::delete_by_id(id).exec(&self.db).await
    }
    // DELETE all items of an invoice (update ke waqt replace karne ke liye)
    pub async fn delete_by_invoice_id(&self, invoice_id: i32) -> Result<DeleteResult, DbErr> {
        InvoiceItem::delete_many()
            .filter(crate::entities::invoice_item::Column::InvoiceId.eq(invoice_id))
            .exec(&self.db)
            .await
    }
}
