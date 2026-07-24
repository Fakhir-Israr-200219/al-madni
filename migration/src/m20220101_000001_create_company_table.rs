use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Company::Table)
                    .if_not_exists()
                    .col(pk_auto(Company::Id))
                    .col(string(Company::Name))
                    .col(string_null(Company::Email))
                    .col(string_null(Company::Phone))
                    .col(string_null(Company::Address))
                    .col(string_null(Company::City))
                    .col(string_null(Company::LogoUrl))
                    .col(boolean(Company::IsActive).default(true))
                    .col(timestamp(Company::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Company::UpdatedAt))
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Company::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
enum Company {
    #[sea_orm(iden = "companies")]
    Table,
    Id,
    Name,
    Email,
    Phone,
    Address,
    City,
    LogoUrl,
    IsActive,
    CreatedAt,
    UpdatedAt,
}