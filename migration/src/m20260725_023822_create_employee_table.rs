use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Employee::Table)
                    .if_not_exists()
                    .col(pk_auto(Employee::Id))
                    .col(integer(Employee::CompanyId)) // ✅ Naya Column (Required/NOT NULL)
                    .col(string(Employee::Name))
                    .col(string_null(Employee::Email))
                    .col(string_null(Employee::Phone))
                    .col(integer_null(Employee::RoleId))
                    .col(string_null(Employee::PinCode))
                    .col(boolean(Employee::IsActive).default(true))
                    .col(timestamp(Employee::CreatedAt).default(Expr::current_timestamp()))
                    .col(timestamp_null(Employee::UpdatedAt))
                    // ✅ Company Foreign Key
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_employee_company_id")
                            .from(Employee::Table, Employee::CompanyId)
                            .to(Company::Table, Company::Id)
                            .on_delete(ForeignKeyAction::Restrict) // Company delete na ho agar employee ho
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    // ✅ Role Foreign Key
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_employee_role_id")
                            .from(Employee::Table, Employee::RoleId)
                            .to(Role::Table, Role::Id)
                            .on_delete(ForeignKeyAction::SetNull)
                            .on_update(ForeignKeyAction::Cascade),
                    )
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Employee::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
pub enum Employee {
    #[sea_orm(iden = "employee")] // Singular table name
    Table,
    Id,
    CompanyId, // ✅ Add kiya
    Name,
    Email,
    Phone,
    RoleId,
    PinCode,
    IsActive,
    CreatedAt,
    UpdatedAt,
}

#[derive(DeriveIden)]
pub enum Role {
    #[sea_orm(iden = "role")] // Singular referenced table
    Table,
    Id,
}

// ✅ Add Company Enum
#[derive(DeriveIden)]
pub enum Company {
    #[sea_orm(iden = "company")]
    Table,
    Id,
}