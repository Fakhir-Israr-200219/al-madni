// // G:\POS\service\src\company_service.rs

// use std::sync::Arc;
// use db::RepoContainer;
// use db::entities::company::Model as CompanyModel;
// // use db::repositories::company_repo::{CreateCompanyInput, UpdateCompanyInput};
// use db::repositories::company_repo::CreateCompanyInput;

// pub struct CompanyService {
//     repos: Arc<RepoContainer>,
// }

// impl CompanyService {
//     pub fn new(repos: Arc<RepoContainer>) -> Self {
//         Self { repos }
//     }

//     // 1. Register Company With Error Handling
//     pub async fn register_company(&self, input: CreateCompanyInput) -> Result<CompanyModel, String> {
//         println!("Service: Registering new company: {}", input.name);

//         // Validation Logic (Service Layer Ka Asli Kaam)
//         if input.name.trim().is_empty() {
//             return Err("Company name cannot be empty!".to_owned());
//         }

//         // DB Layer ko call karna aur SeaORM ke DbErr ko String mein convert karna
//         self.repos.company.create(input)
//             .await
//             .map_err(|e| {
//                 // Yahan hum error ko handle aur log kar rahe hain
//                 eprintln!("Database Error encountered: {:?}", e);
//                 format!("Failed to save company in database: {}", e)
//             })
//     }

//     // 2. Fetch All Companies With Error Handling
//     pub async fn fetch_all_companies(&self) -> Result<Vec<CompanyModel>, String> {
//         self.repos.company.get_all()
//             .await
//             .map_err(|e| format!("Could not fetch companies: {}", e))
//     }
// }

// G:\POS\service\src\company_service.rs

use std::sync::Arc;
use db::RepoContainer;
use db::entities::company::Model as CompanyModel;
// use db::repositories::company_repo::{CreateCompanyInput, UpdateCompanyInput};
use db::repositories::company_repo::CreateCompanyInput;
use crate::error::{AppResult, AppError}; // Hum central type patterns use kar rahe hain

pub struct CompanyService {
    repos: Arc<RepoContainer>,
}

impl CompanyService {
    // Bilkul simple aur saaf constructor, jaisa tum chahte thay!
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Register Company
    pub async fn register_company(&self, input: CreateCompanyInput) -> AppResult<CompanyModel> {
        println!("Service: Registering new company: {}", input.name);

        // Validation bhee direct global format mein
        if input.name.trim().is_empty() {
            return Err(AppError::Validation("Company name cannot be empty!".to_owned()));
        }

        // Kisi heavy manual map_err ki zaroorat nahi, sirf single '?'
        let company = self.repos.company.create(input).await?;
        
        Ok(company)
    }

    // 2. Fetch All Companies
    pub async fn fetch_all_companies(&self) -> AppResult<Vec<CompanyModel>> {
        let companies = self.repos.company.get_all().await?;
        Ok(companies)
    }
}


