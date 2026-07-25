use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Product::Table)
                    .if_not_exists()
                    .col(pk_auto(Product::Id))
                    .col(string(Product::Name))
                    .col(string_null(Product::Sku))
                    .col(string_null(Product::Barcode))
                    .col(text_null(Product::Description))
                    .col(decimal_len(Product::CostPrice, 12, 2))
                    .col(decimal_len(Product::SellingPrice, 12, 2))
                    .col(decimal_len(Product::Quantity, 12, 2).default(0.0))
                    .col(integer_null(Product::MinStockAlert))
                    .col(string_null(Product::Unit))
                    .col(string_null(Product::ImageUrl))
                    .col(boolean(Product::IsActive).default(true))
                    .col(timestamp(Product::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Product::UpdatedAt))
                    .col(integer_null(Product::BrandId))
                    .col(integer_null(Product::CompanyId))
                    .col(integer_null(Product::CategoryId))
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk-product-brand_id")
                            .from(Product::Table, Product::BrandId)
                            .to(Brand::Table, Brand::Id)
                            .on_delete(ForeignKeyAction::SetNull)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk-product-company_id")
                            .from(Product::Table, Product::CompanyId)
                            .to(Company::Table, Company::Id)
                            .on_delete(ForeignKeyAction::SetNull)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk-product-category_id")
                            .from(Product::Table, Product::CategoryId)
                            .to(Category::Table, Category::Id)
                            .on_delete(ForeignKeyAction::SetNull)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Product::Table).to_owned())
            .await
    }
}

// Product Table (Singular: product)
#[derive(DeriveIden)]
enum Product {
    #[sea_orm(iden = "product")]
    Table,
    Id,
    Name,
    Sku,
    Barcode,
    Description,
    CostPrice,
    SellingPrice,
    Quantity,
    MinStockAlert,
    Unit,
    ImageUrl,
    IsActive,
    CreatedAt,
    UpdatedAt,
    BrandId,
    CompanyId,
    CategoryId,
}

// Foreign Key Reference: Brand (Plural: brands)
#[derive(DeriveIden)]
enum Brand {
    #[sea_orm(iden = "brands")]
    Table,
    Id,
}

// Foreign Key Reference: Company (Plural: companies)
#[derive(DeriveIden)]
enum Company {
    #[sea_orm(iden = "companies")]
    Table,
    Id,
}

// Foreign Key Reference: Category (Singular: category)
#[derive(DeriveIden)]
enum Category {
    #[sea_orm(iden = "category")]
    Table,
    Id,
}