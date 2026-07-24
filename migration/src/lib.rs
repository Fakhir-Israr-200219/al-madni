pub use sea_orm_migration::prelude::*;

mod m20220101_000001_create_companies_table;
mod m20260724_041004_create_brands_table;


pub struct Migrator;

#[async_trait::async_trait]
impl MigratorTrait for Migrator {
    fn migrations() -> Vec<Box<dyn MigrationTrait>> {
        vec![
            Box::new(m20220101_000001_create_companies_table::Migration),
            Box::new(m20260724_041004_create_brands_table::Migration)
        ]
    }
}
