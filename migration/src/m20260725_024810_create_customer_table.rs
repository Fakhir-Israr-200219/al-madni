use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Customer::Table)
                    .if_not_exists()
                    .col(pk_auto(Customer::Id))
                    .col(string(Customer::Name))
                    .col(string_null(Customer::Phone))
                    .col(string_null(Customer::WhatsappNumber))
                    .col(string_null(Customer::Email))
                    .col(text_null(Customer::Address))
                    .col(string_null(Customer::Area))
                    .col(string_null(Customer::City))
                    .col(string_null(Customer::PostalCode))
                    .col(integer_null(Customer::EmployeeId)) // Foreign Key to employee table
                    .col(boolean(Customer::IsActive).default(true))
                    .col(timestamp(Customer::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Customer::UpdatedAt))
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_customer_employee_id")
                            .from(Customer::Table, Customer::EmployeeId)
                            .to(Employee::Table, Employee::Id)
                            .on_delete(ForeignKeyAction::SetNull)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Customer::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
pub enum Customer {
    #[sea_orm(iden = "customer")]
    Table,
    Id,
    Name,
    Phone,
    WhatsappNumber,
    Email,
    Address,
    Area,
    City,
    PostalCode,
    EmployeeId,
    IsActive,
    CreatedAt,
    UpdatedAt,
}

#[derive(DeriveIden)]
pub enum Employee {
    #[sea_orm(iden = "employee")]
    Table,
    Id,
}