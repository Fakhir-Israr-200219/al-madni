pub use sea_orm_migration::prelude::*;

mod m20220101_000001_create_company_table;
mod m20260724_041004_create_brand_table;
mod m20260725_005550_create_product_table;
mod m20260725_021152_create_category_table;
mod m20260725_023246_create_role_table;
mod m20260725_023822_create_employee_table;
mod m20260725_024810_create_customer_table;
mod m20260725_045951_create_invoice_table;
mod m20260725_051454_create_invoice_item_table;
mod m20261022_161901_create_payment_table;
mod m20261103_101526_create_setting_table;





pub struct Migrator;

#[async_trait::async_trait]
impl MigratorTrait for Migrator {
    fn migrations() -> Vec<Box<dyn MigrationTrait>> {
        vec![
            Box::new(m20220101_000001_create_company_table::Migration),
            Box::new(m20260724_041004_create_brand_table::Migration),
            Box::new(m20260725_005550_create_product_table::Migration),
            Box::new(m20260725_021152_create_category_table::Migration),
            Box::new(m20260725_023246_create_role_table::Migration),
            Box::new(m20260725_023822_create_employee_table::Migration),
            Box::new(m20260725_024810_create_customer_table::Migration),
            Box::new(m20260725_045951_create_invoice_table::Migration),
            Box::new(m20260725_051454_create_invoice_item_table::Migration),
            Box::new(m20261022_161901_create_payment_table::Migration),
            Box::new(m20261103_101526_create_setting_table::Migration),
        ]
    }
}
