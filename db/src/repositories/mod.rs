pub mod company_repo; // Baad mein file banayenge
pub mod brand_repo;
use sea_orm::DatabaseConnection;
use crate::repositories::company_repo::CompanyRepository;
use crate::repositories::brand_repo::BrandRepository;

pub struct RepoContainer {
    pub db_conn: DatabaseConnection,
    pub company: CompanyRepository,
    pub brand : BrandRepository
    // pub company: CompanyRepository, // Nayi repos yahan aayengi
}

impl RepoContainer {
    pub fn new(db_conn: DatabaseConnection) -> Self {
        Self {
            company: CompanyRepository::new(db_conn.clone()),
            brand : BrandRepository::new(db_conn.clone()),
            db_conn,
        }
    }
}