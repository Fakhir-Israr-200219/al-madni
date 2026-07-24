// G:\POS\service\src\lib.rs
pub mod company_service;
pub mod brand_service;
pub mod error;

// Re-export taake Tauri app ko asani se mil jaye
pub use company_service::CompanyService;
pub use brand_service::BrandService;
pub use error::{AppError, AppResult};