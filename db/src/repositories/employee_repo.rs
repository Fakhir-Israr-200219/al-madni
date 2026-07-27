use sea_orm::{
    prelude::*,
    sea_query::{Alias, Expr, JoinType},
    sqlx::types::chrono,
    *,
};
use serde::{Deserialize, Serialize};

use crate::entities::employee::{
    ActiveModel, Entity as Employee, Model as EmployeeModel,
};

// 1. Create Employee Input DTO
#[derive(Deserialize)]
pub struct CreateEmployeeInput {
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: Option<bool>,
}

// 2. Update Employee Input DTO
#[derive(Deserialize)]
pub struct UpdateEmployeeInput {
    pub id: i32,
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: Option<bool>,
}

// 3. Flat Custom Model for Query Results
#[derive(Debug, Clone, FromQueryResult, Serialize, Deserialize)]
pub struct EmployeeWithRelations {
    pub id: i32,
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub role_id: Option<i32>,
    pub pin_code: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,

    // Role table se joined field
    pub role_name: Option<String>,
}

pub struct EmployeeRepository {
    db: DatabaseConnection,
}

impl EmployeeRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE
    pub async fn create(&self, input: CreateEmployeeInput) -> Result<EmployeeModel, DbErr> {
        let new_employee = ActiveModel {
            id: ActiveValue::NotSet,
            name: Set(input.name),
            email: Set(input.email),
            phone: Set(input.phone),
            role_id: Set(input.role_id),
            pin_code: Set(input.pin_code),
            is_active: Set(input.is_active.unwrap_or(true)),
            created_at: ActiveValue::NotSet,
            updated_at: ActiveValue::NotSet,
        };

        new_employee.insert(&self.db).await
    }

    // READ (Get All with LEFT JOIN on Role)
    pub async fn get_all(&self) -> Result<Vec<EmployeeWithRelations>, DbErr> {
        Employee::find()
            .column_as(Expr::col((Alias::new("role"), Alias::new("name"))), "role_name")
            .join_as(
                JoinType::LeftJoin,
                crate::entities::employee::Relation::Role.def(),
                Alias::new("role"),
            )
            .into_model::<EmployeeWithRelations>()
            .all(&self.db)
            .await
    }

    // READ (Get By ID with LEFT JOIN on Role)
    pub async fn get_by_id(&self, id: i32) -> Result<Option<EmployeeWithRelations>, DbErr> {
        Employee::find_by_id(id)
            .column_as(Expr::col((Alias::new("role"), Alias::new("name"))), "role_name")
            .join_as(
                JoinType::LeftJoin,
                crate::entities::employee::Relation::Role.def(),
                Alias::new("role"),
            )
            .into_model::<EmployeeWithRelations>()
            .one(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateEmployeeInput) -> Result<EmployeeModel, DbErr> {
        let employee: Option<ActiveModel> = Employee::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match employee {
            Some(mut db_employee) => {
                db_employee.name = Set(input.name);
                db_employee.email = Set(input.email);
                db_employee.phone = Set(input.phone);
                db_employee.role_id = Set(input.role_id);
                db_employee.pin_code = Set(input.pin_code);

                if let Some(active) = input.is_active {
                    db_employee.is_active = Set(active);
                }

                db_employee.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_employee.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Employee not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Employee::delete_by_id(id).exec(&self.db).await
    }
}