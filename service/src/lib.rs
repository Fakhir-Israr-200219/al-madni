// G:\POS\service\src\lib.rs
//services
pub mod company_service;
pub mod brand_service;
pub mod role_service;
pub mod category_service;
pub mod product_service;
pub mod employee_service;
pub mod customer_service;
pub mod invoice_service;
//dtos
pub mod dtos;
//helper
pub mod error;
// Re-export taake Tauri app ko asani se mil jaye
pub use company_service::CompanyService;
pub use brand_service::BrandService;
pub use role_service::RoleService;
pub use employee_service::EmployeeService;
pub use product_service::ProductService;
pub use customer_service::CustomerService;
pub use invoice_service::InvoiceService;
pub use error::{AppError, AppResult};