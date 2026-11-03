pub mod company_repo; // Baad mein file banayenge
pub mod brand_repo;
pub mod product_repo;
pub mod category_repo;
pub mod role_repo;
pub mod employee_repo;
pub mod customer_repo;
pub mod invoice_repo;
pub mod invoice_item_repo;
pub mod payment_repo;
pub mod dashboard_repo;
pub mod setting_repo;
use sea_orm::DatabaseConnection;
use crate::repositories::category_repo::CategoryRepository;
use crate::repositories::company_repo::CompanyRepository;
use crate::repositories::brand_repo::BrandRepository;
use crate::repositories::customer_repo::CustomerRepository;
use crate::repositories::employee_repo::EmployeeRepository;
use crate::repositories::invoice_item_repo::InvoiceItemRepository;
use crate::repositories::invoice_repo::InvoiceRepository;
use crate::repositories::product_repo::ProductRepository;
use crate::repositories::role_repo::RoleRepository;
use crate::repositories::payment_repo::PaymentRepository;
use crate::repositories::dashboard_repo::DashboardRepository;
use crate::repositories::setting_repo::SettingRepository;

pub struct RepoContainer {
    pub db_conn: DatabaseConnection,
    pub company: CompanyRepository,
    pub brand : BrandRepository,
    pub product : ProductRepository,
    pub category : CategoryRepository,
    pub role : RoleRepository,
    pub employee : EmployeeRepository,
    pub customer : CustomerRepository,
    pub invoice : InvoiceRepository,
    pub invoice_item : InvoiceItemRepository,
    pub payment : PaymentRepository,
    pub dashboard : DashboardRepository,
    pub setting : SettingRepository
}

impl RepoContainer {
    pub fn new(db_conn: DatabaseConnection) -> Self {
        Self {
            company: CompanyRepository::new(db_conn.clone()),
            brand : BrandRepository::new(db_conn.clone()),
            product : ProductRepository::new(db_conn.clone()),
            category : CategoryRepository::new(db_conn.clone()),
            role : RoleRepository::new(db_conn.clone()),
            employee : EmployeeRepository::new(db_conn.clone()),
            customer : CustomerRepository::new(db_conn.clone()),
            invoice : InvoiceRepository::new(db_conn.clone()),
            invoice_item : InvoiceItemRepository::new(db_conn.clone()),
            payment: PaymentRepository::new(db_conn.clone()),
            dashboard : DashboardRepository::new(db_conn.clone()),
            setting : SettingRepository::new(db_conn.clone()),
            db_conn,
        }
    }
}