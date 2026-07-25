use sea_orm::{sqlx::types::chrono, *};
use serde::Deserialize;

use crate::entities::category::{
    ActiveModel, Entity as Category, Model as CategoryModel,
};

// 1. Create Category Input DTO
#[derive(Deserialize)]
pub struct CreateCategoryInput {
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

// 2. Update Category Input DTO
#[derive(Deserialize)]
pub struct UpdateCategoryInput {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

pub struct CategoryRepository {
    db: DatabaseConnection,
}

impl CategoryRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE
    pub async fn create(&self, input: CreateCategoryInput) -> Result<CategoryModel, DbErr> {
        let new_category = ActiveModel {
            id: ActiveValue::NotSet,
            name: Set(input.name),
            description: Set(input.description),
            is_active: Set(input.is_active.unwrap_or(true)),
            created_at: ActiveValue::NotSet,
            updated_at: ActiveValue::NotSet,
        };

        new_category.insert(&self.db).await
    }

    // READ (Get All)
    pub async fn get_all(&self) -> Result<Vec<CategoryModel>, DbErr> {
        Category::find().all(&self.db).await
    }

    // READ (Get By ID)
    pub async fn get_by_id(&self, id: i32) -> Result<Option<CategoryModel>, DbErr> {
        Category::find_by_id(id).one(&self.db).await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateCategoryInput) -> Result<CategoryModel, DbErr> {
        let category: Option<ActiveModel> = Category::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match category {
            Some(mut db_category) => {
                db_category.name = Set(input.name);
                db_category.description = Set(input.description);

                if let Some(active) = input.is_active {
                    db_category.is_active = Set(active);
                }

                db_category.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_category.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Category not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Category::delete_by_id(id).exec(&self.db).await
    }
}