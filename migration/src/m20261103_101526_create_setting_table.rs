use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Setting::Table)
                    .if_not_exists()
                    .col(pk_auto(Setting::Id))
                    .col(string(Setting::Key).unique_key())
                    .col(text(Setting::Value))
                    .col(timestamp(Setting::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Setting::UpdatedAt))
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager.drop_table(Table::drop().table(Setting::Table).to_owned()).await
    }
}

#[derive(DeriveIden)]
pub enum Setting {
    #[sea_orm(iden = "setting")]
    Table,
    Id,
    Key,
    Value,
    CreatedAt,
    UpdatedAt,
}