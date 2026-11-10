use sea_orm::{prelude::*, sqlx::types::chrono, *};
use crate::dtos::customer::{CreateCustomerDto, CustomerResponseDto, UpdateCustomerDto};
use crate::entities::customer::{ActiveModel, Entity as Customer, Model as CustomerModel,Column as CustomerColumn};
use crate::entities::employee::{Column as EmployeeColumn, Entity as EmployeeEntity};

pub struct CustomerRepository {
    db: DatabaseConnection,
}

impl CustomerRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    pub async fn create(&self, input: CreateCustomerDto) -> Result<CustomerModel, DbErr> {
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

    pub async fn get_all(&self) -> Result<Vec<CustomerResponseDto>, DbErr> {
        Customer::find()
            .left_join(EmployeeEntity)
            .column_as(EmployeeColumn::Name, "employee_name")
            .order_by_desc(CustomerColumn::Id) 
            .into_model::<CustomerResponseDto>()
            .all(&self.db)
            .await
    }

    pub async fn get_by_id(&self, id: i32) -> Result<Option<CustomerResponseDto>, DbErr> {
        Customer::find_by_id(id)
            .left_join(EmployeeEntity)
            .column_as(EmployeeColumn::Name, "employee_name")
            .into_model::<CustomerResponseDto>()
            .one(&self.db)
            .await
    }

    pub async fn update(&self, input: UpdateCustomerDto) -> Result<CustomerModel, DbErr> {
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

    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Customer::delete_by_id(id).exec(&self.db).await
    }
}