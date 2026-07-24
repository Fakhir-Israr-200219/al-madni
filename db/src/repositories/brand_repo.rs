use sea_orm::{sqlx::types::chrono, *};
use crate::entities::brand::{Entity as Brand, Model as BrandModel, ActiveModel};
use serde::Deserialize;

// 1. Create Input DTO
#[derive(Deserialize)]
pub struct CreateBrandInput {
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
    pub company_id: i32,
}

// 2. Update Input DTO
#[derive(Deserialize)]
pub struct UpdateBrandInput {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
    pub company_id: i32,
}

pub struct BrandRepository {
    db: DatabaseConnection,
}

impl BrandRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // Create Brand
    pub async fn create(&self, input: CreateBrandInput) -> Result<BrandModel, DbErr> {
        let new_brand = ActiveModel {
            id: ActiveValue::NotSet,
            name: Set(input.name),
            description: Set(input.description),
            is_active: Set(input.is_active.unwrap_or(true)),
            company_id: Set(input.company_id),
            created_at: ActiveValue::NotSet, // DB default timestamp execute hoga
            updated_at: ActiveValue::NotSet,
        };

        new_brand.insert(&self.db).await
    }

    // Get All Brands
    pub async fn get_all(&self) -> Result<Vec<BrandModel>, DbErr> {
        Brand::find().all(&self.db).await
    }

    // Get Brand By ID
    pub async fn get_by_id(&self, id: i32) -> Result<Option<BrandModel>, DbErr> {
        Brand::find_by_id(id).one(&self.db).await
    }

    // Get Brands By Company ID
    pub async fn get_by_company_id(&self, company_id: i32) -> Result<Vec<BrandModel>, DbErr> {
        Brand::find()
            .filter(crate::entities::brand::Column::CompanyId.eq(company_id))
            .all(&self.db)
            .await
    }

    // Update Brand
    pub async fn update(&self, input: UpdateBrandInput) -> Result<BrandModel, DbErr> {
        let brand: Option<ActiveModel> = Brand::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match brand {
            Some(mut db_brand) => {
                db_brand.name = Set(input.name);
                db_brand.description = Set(input.description);
                if let Some(active) = input.is_active {
                    db_brand.is_active = Set(active);
                }
                db_brand.company_id = Set(input.company_id);
                db_brand.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_brand.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Brand not found".to_owned())),
        }
    }

    // Delete Brand
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Brand::delete_by_id(id).exec(&self.db).await
    }
}