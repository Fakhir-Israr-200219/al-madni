use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Role::Table)
                    .if_not_exists()
                    .col(pk_auto(Role::Id))
                    .col(string(Role::Name)) // e.g. "Admin", "Cashier", "Manager"
                    .col(text_null(Role::Description))
                    .col(boolean(Role::IsActive).default(true))
                    .col(timestamp(Role::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Role::UpdatedAt))
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Role::Table).to_owned())
            .await
    }
}

// Table name: roles (Plural)
#[derive(DeriveIden)]
pub enum Role {
    #[sea_orm(iden = "role")]
    Table,
    Id,
    Name,
    Description,
    IsActive,
    CreatedAt,
    UpdatedAt,
}