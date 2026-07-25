use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(InvoiceItem::Table)
                    .if_not_exists()
                    .col(pk_auto(InvoiceItem::Id))
                    .col(integer(InvoiceItem::InvoiceId))
                    .col(integer(InvoiceItem::ProductId))
                    .col(integer(InvoiceItem::Quantity))
                    .col(decimal(InvoiceItem::UnitPrice))
                    .col(decimal_null(InvoiceItem::DiscountPercentage)) // e.g. 5.0
                    .col(decimal(InvoiceItem::ManualDiscount).default(0.0)) // e.g. 20.0
                    .col(decimal(InvoiceItem::TotalDiscount).default(0.0))  // Calculated item discount
                    .col(decimal(InvoiceItem::Subtotal))                 // Final item total after discount
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_invoice_item_invoice_id")
                            .from(InvoiceItem::Table, InvoiceItem::InvoiceId)
                            .to(Invoice::Table, Invoice::Id)
                            .on_delete(ForeignKeyAction::Cascade)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_invoice_item_product_id")
                            .from(InvoiceItem::Table, InvoiceItem::ProductId)
                            .to(Product::Table, Product::Id)
                            .on_delete(ForeignKeyAction::Restrict)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(InvoiceItem::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
pub enum InvoiceItem {
    #[sea_orm(iden = "invoice_item")]
    Table,
    Id,
    InvoiceId,
    ProductId,
    Quantity,
    UnitPrice,
    DiscountPercentage,
    ManualDiscount,
    TotalDiscount,
    Subtotal,
}

#[derive(DeriveIden)]
pub enum Invoice {
    #[sea_orm(iden = "invoice")]
    Table,
    Id,
}

#[derive(DeriveIden)]
pub enum Product {
    #[sea_orm(iden = "product")]
    Table,
    Id,
}