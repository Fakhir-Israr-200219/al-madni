use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Credit::Table)
                    .if_not_exists()
                    .col(pk_auto(Credit::Id))
                    .col(integer_null(Credit::CustomerId))
                    .col(integer(Credit::EmployeeId))
                    .col(integer(Credit::InvoiceId))
                    .col(decimal(Credit::TotalInvoiceAmount))
                    .col(decimal(Credit::Balance).default(0.0))
                    .col(decimal(Credit::CurrentPaidAmount).default(0.0))
                    .col(timestamp(Credit::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Credit::UpdatedAt))
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_credit_customer_id")
                            .from(Credit::Table, Credit::CustomerId)
                            .to(Customer::Table, Customer::Id)
                            .on_delete(ForeignKeyAction::SetNull)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_credit_employee_id")
                            .from(Credit::Table, Credit::EmployeeId)
                            .to(Employee::Table, Employee::Id)
                            .on_delete(ForeignKeyAction::Restrict)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_credit_invoice_id")
                            .from(Credit::Table, Credit::InvoiceId)
                            .to(Invoice::Table, Invoice::Id)
                            .on_delete(ForeignKeyAction::Cascade)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Credit::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
pub enum Credit {
    #[sea_orm(iden = "credit")]
    Table,
    Id,
    CustomerId,
    EmployeeId,
    InvoiceId,
    TotalInvoiceAmount,
    Balance,
    CurrentPaidAmount,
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
pub enum Invoice {
    #[sea_orm(iden = "invoice")]
    Table,
    Id,
}