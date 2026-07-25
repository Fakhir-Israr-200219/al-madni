use sea_orm::{sqlx::types::chrono, *};
use serde::Deserialize;

use crate::entities::role::{
    ActiveModel, Entity as Role, Model as RoleModel,
};

// 1. Create Role Input DTO
#[derive(Deserialize)]
pub struct CreateRoleInput {
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

// 2. Update Role Input DTO
#[derive(Deserialize)]
pub struct UpdateRoleInput {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

pub struct RoleRepository {
    db: DatabaseConnection,
}

impl RoleRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE
    pub async fn create(&self, input: CreateRoleInput) -> Result<RoleModel, DbErr> {
        let new_role = ActiveModel {
            id: ActiveValue::NotSet,
            name: Set(input.name),
            description: Set(input.description),
            is_active: Set(input.is_active.unwrap_or(true)),
            created_at: ActiveValue::NotSet,
            updated_at: ActiveValue::NotSet,
        };

        new_role.insert(&self.db).await
    }

    // READ (Get All)
    pub async fn get_all(&self) -> Result<Vec<RoleModel>, DbErr> {
        Role::find().all(&self.db).await
    }

    // READ (Get By ID)
    pub async fn get_by_id(&self, id: i32) -> Result<Option<RoleModel>, DbErr> {
        Role::find_by_id(id).one(&self.db).await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateRoleInput) -> Result<RoleModel, DbErr> {
        let role: Option<ActiveModel> = Role::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match role {
            Some(mut db_role) => {
                db_role.name = Set(input.name);
                db_role.description = Set(input.description);

                if let Some(active) = input.is_active {
                    db_role.is_active = Set(active);
                }

                db_role.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_role.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Role not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Role::delete_by_id(id).exec(&self.db).await
    }
}