use sea_orm::{
    prelude::*,
    sea_query::{Alias, Expr, JoinType},
    sqlx::types::chrono,
    *,
};

use crate::dtos::product::{CreateProductDto, ProductResponseDto, UpdateProductDto};
use crate::entities::product::{ActiveModel, Entity as Product, Model as ProductModel,Column as ProductColumn};

pub struct ProductRepository {
    db: DatabaseConnection,
}

impl ProductRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE
    pub async fn create(&self, input: CreateProductDto) -> Result<ProductModel, DbErr> {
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
    pub async fn get_all(&self) -> Result<Vec<ProductResponseDto>, DbErr> {
        Product::find()
            .column_as(
                Expr::col((Alias::new("brand"), Alias::new("name"))),
                "brand_name",
            )
            .column_as(
                Expr::col((Alias::new("company"), Alias::new("name"))),
                "company_name",
            )
            .column_as(
                Expr::col((Alias::new("category"), Alias::new("name"))),
                "category_name",
            )
            .join_as(
                JoinType::LeftJoin,
                crate::entities::product::Relation::Brand.def(),
                Alias::new("brand"),
            )
            .join_as(
                JoinType::LeftJoin,
                crate::entities::product::Relation::Company.def(),
                Alias::new("company"),
            )
            .join_as(
                JoinType::LeftJoin,
                crate::entities::product::Relation::Category.def(),
                Alias::new("category"),
            )
            // ✅ Yahan Descending order lagaya
            .order_by_desc(ProductColumn::Id)
            .into_model::<ProductResponseDto>()
            .all(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateProductDto) -> Result<ProductModel, DbErr> {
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
