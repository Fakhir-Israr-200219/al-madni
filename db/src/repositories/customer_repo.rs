use sea_orm::{prelude::*, sqlx::types::chrono, *};
use serde::{Deserialize, Serialize};

use crate::entities::customer::{
    ActiveModel, Entity as Customer, Model as CustomerModel,
};
use crate::entities::employee::{Column as EmployeeColumn, Entity as EmployeeEntity};

// 1. Response DTO (Client/API response ke liye with employee_name)
#[derive(Debug, Serialize, FromQueryResult)]
pub struct CustomerResponseDto {
    pub id: i32,
    pub name: String,
    pub phone: Option<String>,
    pub whatsapp_number: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub area: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub employee_id: Option<i32>,
    pub is_active: bool,
    pub created_at: DateTime,
    pub updated_at: Option<DateTime>,
    pub employee_name: Option<String>, // Left Join se aayega
}

// 2. Create Customer Input DTO
#[derive(Deserialize)]
pub struct CreateCustomerInput {
    pub name: String,
    pub phone: Option<String>,
    pub whatsapp_number: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub area: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub employee_id: Option<i32>,
    pub is_active: Option<bool>,
}

// 3. Update Customer Input DTO
#[derive(Deserialize)]
pub struct UpdateCustomerInput {
    pub id: i32,
    pub name: String,
    pub phone: Option<String>,
    pub whatsapp_number: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub area: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub employee_id: Option<i32>,
    pub is_active: Option<bool>,
}

pub struct CustomerRepository {
    db: DatabaseConnection,
}

impl CustomerRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // CREATE
    pub async fn create(&self, input: CreateCustomerInput) -> Result<CustomerModel, DbErr> {
        let new_customer = ActiveModel {
            id: ActiveValue::NotSet,
            name: Set(input.name),
            phone: Set(input.phone),
            whatsapp_number: Set(input.whatsapp_number),
            email: Set(input.email),
            address: Set(input.address),
            area: Set(input.area),
            city: Set(input.city),
            postal_code: Set(input.postal_code),
            employee_id: Set(input.employee_id),
            is_active: Set(input.is_active.unwrap_or(true)),
            created_at: ActiveValue::NotSet,
            updated_at: ActiveValue::NotSet,
        };

        new_customer.insert(&self.db).await
    }

    // READ (Get All - Left Join with Employee)
    pub async fn get_all(&self) -> Result<Vec<CustomerResponseDto>, DbErr> {
        Customer::find()
            .left_join(EmployeeEntity)
            .column_as(EmployeeColumn::Name, "employee_name")
            .into_model::<CustomerResponseDto>()
            .all(&self.db)
            .await
    }

    // READ (Get By ID - Left Join with Employee)
    pub async fn get_by_id(&self, id: i32) -> Result<Option<CustomerResponseDto>, DbErr> {
        Customer::find_by_id(id)
            .left_join(EmployeeEntity)
            .column_as(EmployeeColumn::Name, "employee_name")
            .into_model::<CustomerResponseDto>()
            .one(&self.db)
            .await
    }

    // UPDATE
    pub async fn update(&self, input: UpdateCustomerInput) -> Result<CustomerModel, DbErr> {
        let customer: Option<ActiveModel> = Customer::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match customer {
            Some(mut db_customer) => {
                db_customer.name = Set(input.name);
                db_customer.phone = Set(input.phone);
                db_customer.whatsapp_number = Set(input.whatsapp_number);
                db_customer.email = Set(input.email);
                db_customer.address = Set(input.address);
                db_customer.area = Set(input.area);
                db_customer.city = Set(input.city);
                db_customer.postal_code = Set(input.postal_code);
                db_customer.employee_id = Set(input.employee_id);

                if let Some(active) = input.is_active {
                    db_customer.is_active = Set(active);
                }

                db_customer.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_customer.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Customer not found".to_owned())),
        }
    }

    // DELETE
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Customer::delete_by_id(id).exec(&self.db).await
    }
}