use sea_orm::{
    prelude::*,
    sqlx::types::chrono,
    *,
};

use crate::dtos::employee::{
    CreateEmployeeDto, EmployeeResponseDto, UpdateEmployeeDto,
};
use crate::entities::employee::{
    ActiveModel, Entity as Employee, Model as EmployeeModel, Column as EmployeeColumn,
};
// ✅ Direct imports (alias ki zaroorat nahi)
use crate::entities::company::{Column as CompanyColumn, Entity as CompanyEntity};
use crate::entities::role::{Column as RoleColumn, Entity as RoleEntity};

pub struct EmployeeRepository {
    db: DatabaseConnection,
}

impl EmployeeRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE
    pub async fn create(&self, input: CreateEmployeeDto) -> Result<EmployeeModel, DbErr> {
        let new_employee = ActiveModel {
            id: ActiveValue::NotSet,
            company_id: Set(input.company_id),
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

    // ✅ READ ALL — invoice pattern, koi alias nahi
    pub async fn get_all(&self) -> Result<Vec<EmployeeResponseDto>, DbErr> {
        Employee::find()
            .left_join(CompanyEntity)                             // ✅ direct join
            .left_join(RoleEntity)
            .column_as(CompanyColumn::Name, "company_name")       // ✅ direct column
            .column_as(RoleColumn::Name, "role_name")
            .order_by_desc(EmployeeColumn::Id)
            .into_model::<EmployeeResponseDto>()
            .all(&self.db)
            .await
    }

    // ✅ READ BY ID — same pattern
    pub async fn get_by_id(&self, id: i32) -> Result<Option<EmployeeResponseDto>, DbErr> {
        Employee::find_by_id(id)
            .left_join(CompanyEntity)
            .left_join(RoleEntity)
            .column_as(CompanyColumn::Name, "company_name")
            .column_as(RoleColumn::Name, "role_name")
            .into_model::<EmployeeResponseDto>()
            .one(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateEmployeeDto) -> Result<EmployeeModel, DbErr> {
        let employee: Option<ActiveModel> = Employee::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match employee {
            Some(mut db_employee) => {
                db_employee.company_id = Set(input.company_id);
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