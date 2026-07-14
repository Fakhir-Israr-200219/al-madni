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

// use std::sync::Arc;
// use db::RepoContainer;
// use db::entities::company::Model as CompanyModel;
// // use db::repositories::company_repo::{CreateCompanyInput, UpdateCompanyInput};
// use db::repositories::company_repo::CreateCompanyInput;
// use crate::error::{AppResult, AppError}; // Hum central type patterns use kar rahe hain

// pub struct CompanyService {
//     repos: Arc<RepoContainer>,
// }

// impl CompanyService {
//     // Bilkul simple aur saaf constructor, jaisa tum chahte thay!
//     pub fn new(repos: Arc<RepoContainer>) -> Self {
//         Self { repos }
//     }

//     // 1. Register Company
//     pub async fn register_company(&self, input: CreateCompanyInput) -> AppResult<CompanyModel> {
//         println!("Service: Registering new company: {}", input.name);

//         // Validation bhee direct global format mein
//         if input.name.trim().is_empty() {
//             return Err(AppError::Validation("Company name cannot be empty!".to_owned()));
//         }

//         // Kisi heavy manual map_err ki zaroorat nahi, sirf single '?'
//         let company = self.repos.company.create(input).await?;
        
//         Ok(company)
//     }

//     // 2. Fetch All Companies
//     pub async fn fetch_all_companies(&self) -> AppResult<Vec<CompanyModel>> {
//         let companies = self.repos.company.get_all().await?;
//         Ok(companies)
//     }
// }


use std::sync::Arc;
use db::RepoContainer;
use db::entities::company::Model as CompanyModel;
use db::repositories::company_repo::{CreateCompanyInput, UpdateCompanyInput}; // UpdateCompanyInput ko uncomment kar diya
use crate::error::{AppResult, AppError}; 

pub struct CompanyService {
    repos: Arc<RepoContainer>,
}

impl CompanyService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Register Company
    pub async fn register_company(&self, input: CreateCompanyInput) -> AppResult<CompanyModel> {
        println!("Service: Registering new company: {}", input.name);

        if input.name.trim().is_empty() {
            return Err(AppError::Validation("Company name cannot be empty!".to_owned()));
        }

        let company = self.repos.company.create(input).await?;
        Ok(company)
    }

    // 2. Fetch All Companies
    pub async fn fetch_all_companies(&self) -> AppResult<Vec<CompanyModel>> {
        let companies = self.repos.company.get_all().await?;
        Ok(companies)
    }

    // 3. Update Company
    pub async fn update_company(&self, input: UpdateCompanyInput) -> AppResult<CompanyModel> {
        if input.name.trim().is_empty() {
            return Err(AppError::Validation("Company name cannot be empty!".to_owned()));
        }

        let updated_company = self.repos.company.update(input).await?;
        Ok(updated_company)
    }

    // 4. Fetch Company By ID
    pub async fn fetch_company_by_id(&self, id: i32) -> AppResult<CompanyModel> {
        let company = self.repos.company.get_by_id(id).await?;
        
        // Agar Option mein None aaye to custom NotFound error return karein ge
        match company {
            Some(c) => Ok(c),
            None => Err(AppError::NotFound("Company not found".to_owned())),
        }
    }

    // 5. Delete Company
    pub async fn delete_company(&self, id: i32) -> AppResult<()> {
        let result = self.repos.company.delete(id).await?;
        
        // Check karte hain ke waqai koi row delete hui ya nahi
        if result.rows_affected == 0 {
            return Err(AppError::NotFound("Company not found to delete".to_owned()));
        }
        
        Ok(())
    }
}

