// migrations/..._create_invoice.rs
use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Invoice::Table)
                    .if_not_exists()
                    .col(pk_auto(Invoice::Id))
                    .col(string(Invoice::InvoiceNumber).unique_key())
                    .col(integer_null(Invoice::CustomerId))
                    .col(integer(Invoice::EmployeeId))
                    .col(integer(Invoice::CompanyId))
                    .col(decimal(Invoice::TotalAmount))
                    .col(decimal(Invoice::DiscountAmount).default(0.0))
                    .col(decimal(Invoice::TaxAmount).default(0.0))
                    .col(decimal(Invoice::GrandTotal))
                    .col(decimal(Invoice::DueAmount).default(0.0))
                    .col(string(Invoice::Status))
                    .col(timestamp(Invoice::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Invoice::UpdatedAt))
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_invoice_customer_id")
                            .from(Invoice::Table, Invoice::CustomerId)
                            .to(Customer::Table, Customer::Id)
                            .on_delete(ForeignKeyAction::SetNull)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_invoice_employee_id")
                            .from(Invoice::Table, Invoice::EmployeeId)
                            .to(Employee::Table, Employee::Id)
                            .on_delete(ForeignKeyAction::Restrict)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                     .foreign_key(
                        ForeignKey::create()
                            .name("fk_invoice_company_id")
                            .from(Invoice::Table, Invoice::CompanyId)
                            .to(Company::Table, Company::Id)
                            .on_delete(ForeignKeyAction::Restrict) // Company delete na ho agar invoice ho
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Invoice::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
pub enum Invoice {
    #[sea_orm(iden = "invoice")]
    Table,
    Id,
    InvoiceNumber,
    CustomerId,
    EmployeeId,
    CompanyId,
    TotalAmount,
    DiscountAmount,
    TaxAmount,
    GrandTotal,
    DueAmount,
    Status,
    CreatedAt,
    UpdatedAt,
}

#[derive(DeriveIden)]
pub enum Customer {
    #[sea_orm(iden = "customer")]
    Table,
    Id,
}

#[derive(DeriveIden)]
pub enum Employee {
    #[sea_orm(iden = "employee")]
    Table,
    Id,
}
#[derive(DeriveIden)]
pub enum Company {
    #[sea_orm(iden = "company")]
    Table,
    Id,
}