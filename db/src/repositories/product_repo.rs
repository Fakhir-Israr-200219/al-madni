use rust_decimal::Decimal;
use sea_orm::{
    prelude::*,
    sea_query::{Alias, Expr, JoinType},
    sqlx::types::chrono,
    *,
};
use serde::{Deserialize, Serialize};

use crate::entities::product::{ActiveModel, Entity as Product, Model as ProductModel};

// 1. Create Product Input DTO
#[derive(Deserialize)]
pub struct CreateProductInput {
    pub name: String,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub description: Option<String>,
    pub cost_price: Decimal,
    pub selling_price: Decimal,
    pub quantity: Decimal,
    pub min_stock_alert: Option<i32>,
    pub unit: Option<String>,
    pub image_url: Option<String>,
    pub is_active: Option<bool>,
    pub brand_id: Option<i32>,
    pub company_id: Option<i32>,
    pub category_id: Option<i32>,
}

// 2. Update Product Input DTO
#[derive(Deserialize)]
pub struct UpdateProductInput {
    pub id: i32,
    pub name: String,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub description: Option<String>,
    pub cost_price: Decimal,
    pub selling_price: Decimal,
    pub quantity: Decimal,
    pub min_stock_alert: Option<i32>,
    pub unit: Option<String>,
    pub image_url: Option<String>,
    pub is_active: Option<bool>,
    pub brand_id: Option<i32>,
    pub company_id: Option<i32>,
    pub category_id: Option<i32>,
}

// 3. Joined Custom Result DTO
#[derive(Debug, Clone, FromQueryResult, Serialize, Deserialize)]
pub struct ProductWithRelations {
    pub id: i32,
    pub name: String,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub description: Option<String>,
    pub cost_price: Decimal,
    pub selling_price: Decimal,
    pub quantity: Decimal,
    pub min_stock_alert: Option<i32>,
    pub unit: Option<String>,
    pub image_url: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,
    pub brand_id: Option<i32>,
    pub company_id: Option<i32>,
    pub category_id: Option<i32>,

    // Joined Names
    pub brand_name: Option<String>,
    pub company_name: Option<String>,
    pub category_name: Option<String>,
}

pub struct ProductRepository {
    db: DatabaseConnection,
}

impl ProductRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE
    pub async fn create(&self, input: CreateProductInput) -> Result<ProductModel, DbErr> {
        let new_product = ActiveModel {
            id: ActiveValue::NotSet,
            name: Set(input.name),
            sku: Set(input.sku),
            barcode: Set(input.barcode),
            description: Set(input.description),
            cost_price: Set(input.cost_price),
            selling_price: Set(input.selling_price),
            quantity: Set(input.quantity),
            min_stock_alert: Set(input.min_stock_alert),
            unit: Set(input.unit),
            image_url: Set(input.image_url),
            is_active: Set(input.is_active.unwrap_or(true)),
            brand_id: Set(input.brand_id),
            company_id: Set(input.company_id),
            category_id: Set(input.category_id),
            created_at: ActiveValue::NotSet,
            updated_at: ActiveValue::NotSet,
        };

        new_product.insert(&self.db).await
    }

    // READ (Get All with JOIN relations)
    pub async fn get_all(&self) -> Result<Vec<ProductWithRelations>, DbErr> {
        Product::find()
            .column_as(
                Expr::col((Alias::new("brands"), Alias::new("name"))),
                "brand_name",
            )
            .column_as(
                Expr::col((Alias::new("companies"), Alias::new("name"))),
                "company_name",
            )
            .column_as(
                Expr::col((Alias::new("category"), Alias::new("name"))),
                "category_name",
            )
            .join_as(
                JoinType::LeftJoin,
                crate::entities::product::Relation::Brand.def(),
                Alias::new("brands"),
            )
            .join_as(
                JoinType::LeftJoin,
                crate::entities::product::Relation::Company.def(),
                Alias::new("companies"),
            )
            .join_as(
                JoinType::LeftJoin,
                crate::entities::product::Relation::Category.def(),
                Alias::new("category"),
            )
            .into_model::<ProductWithRelations>()
            .all(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateProductInput) -> Result<ProductModel, DbErr> {
        let product: Option<ActiveModel> = Product::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match product {
            Some(mut db_product) => {
                db_product.name = Set(input.name);
                db_product.sku = Set(input.sku);
                db_product.barcode = Set(input.barcode);
                db_product.description = Set(input.description);
                db_product.cost_price = Set(input.cost_price);
                db_product.selling_price = Set(input.selling_price);
                db_product.quantity = Set(input.quantity);
                db_product.min_stock_alert = Set(input.min_stock_alert);
                db_product.unit = Set(input.unit);
                db_product.image_url = Set(input.image_url);

                if let Some(active) = input.is_active {
                    db_product.is_active = Set(active);
                }

                db_product.brand_id = Set(input.brand_id);
                db_product.company_id = Set(input.company_id);
                db_product.category_id = Set(input.category_id);
                db_product.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_product.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Product not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Product::delete_by_id(id).exec(&self.db).await
    }

    pub async fn get_by_id(&self, id: i32) -> Result<Option<ProductModel>, DbErr> {
        Product::find_by_id(id).one(&self.db).await
    }
}
