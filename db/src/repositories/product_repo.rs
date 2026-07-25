use sea_orm::{sqlx::types::chrono, *};
use rust_decimal::Decimal;
use serde::Deserialize;

use crate::entities::product::{Entity as Product, Model as ProductModel, ActiveModel, Column as ProductColumn};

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
    pub category_id: Option<i32>, // Added category_id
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
    pub category_id: Option<i32>, // Added category_id
}

pub struct ProductRepository {
    db: DatabaseConnection,
}

impl ProductRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // Create Product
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
            category_id: Set(input.category_id), // Set category_id
            created_at: ActiveValue::NotSet, // Database default timestamp use hoga
            updated_at: ActiveValue::NotSet,
        };

        new_product.insert(&self.db).await
    }

    // Get All Products
    pub async fn get_all(&self) -> Result<Vec<ProductModel>, DbErr> {
        Product::find().all(&self.db).await
    }

    // Get Product By ID
    pub async fn get_by_id(&self, id: i32) -> Result<Option<ProductModel>, DbErr> {
        Product::find_by_id(id).one(&self.db).await
    }

    // Get Products By Category ID
    pub async fn get_by_category_id(&self, category_id: i32) -> Result<Vec<ProductModel>, DbErr> {
        Product::find()
            .filter(ProductColumn::CategoryId.eq(category_id))
            .all(&self.db)
            .await
    }

    // Get Products By Company ID
    pub async fn get_by_company_id(&self, company_id: i32) -> Result<Vec<ProductModel>, DbErr> {
        Product::find()
            .filter(ProductColumn::CompanyId.eq(company_id))
            .all(&self.db)
            .await
    }

    // Get Products By Brand ID
    pub async fn get_by_brand_id(&self, brand_id: i32) -> Result<Vec<ProductModel>, DbErr> {
        Product::find()
            .filter(ProductColumn::BrandId.eq(brand_id))
            .all(&self.db)
            .await
    }

    // Search By Barcode (POS Scanners ke liye fast lookup)
    pub async fn get_by_barcode(&self, barcode: &str) -> Result<Option<ProductModel>, DbErr> {
        Product::find()
            .filter(ProductColumn::Barcode.eq(barcode))
            .one(&self.db)
            .await
    }

    // Update Product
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
                db_product.category_id = Set(input.category_id); // Update category_id
                db_product.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_product.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Product not found".to_owned())),
        }
    }

    // Delete Product
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Product::delete_by_id(id).exec(&self.db).await
    }
}