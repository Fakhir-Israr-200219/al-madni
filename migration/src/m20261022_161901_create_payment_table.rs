use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Payment::Table)
                    .if_not_exists()
                    .col(pk_auto(Payment::Id))
                    .col(integer(Payment::InvoiceId))
                    .col(integer_null(Payment::CustomerId))
                    .col(integer(Payment::EmployeeId))
                    .col(decimal(Payment::Amount))
                    .col(string(Payment::PaymentMethod))
                    .col(date(Payment::PaymentDate))
                    .col(string_null(Payment::Note))
                    .col(timestamp(Payment::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Payment::UpdatedAt))
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_payment_invoice_id")
                            .from(Payment::Table, Payment::InvoiceId)
                            .to(Invoice::Table, Invoice::Id)
                            .on_delete(ForeignKeyAction::Cascade)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_payment_customer_id")
                            .from(Payment::Table, Payment::CustomerId)
                            .to(Customer::Table, Customer::Id)
                            .on_delete(ForeignKeyAction::SetNull)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_payment_employee_id")
                            .from(Payment::Table, Payment::EmployeeId)
                            .to(Employee::Table, Employee::Id)
                            .on_delete(ForeignKeyAction::Restrict)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .to_owned(),
            )
            .await?;

        // ✅ Performance index — invoice_id pe queries fast
        manager
            .create_index(
                Index::create()
                    .name("idx_payment_invoice_id")
                    .table(Payment::Table)
                    .col(Payment::InvoiceId)
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Payment::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
pub enum Payment {
    #[sea_orm(iden = "payment")]
    Table,
    Id,
    InvoiceId,
    CustomerId,
    EmployeeId,
    Amount,
    PaymentMethod,
    PaymentDate,
    Note,
    CreatedAt,
    UpdatedAt,
}

#[derive(DeriveIden)]
pub enum Invoice {
    #[sea_orm(iden = "invoice")]
    Table,
    Id,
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