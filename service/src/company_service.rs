use std::sync::Arc;
use db::RepoContainer;
use db::entities::company::Model as CompanyModel;
use db::dtos::company::{CreateCompanyInput, UpdateCompanyInput};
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

        // Validation
        if input.name.trim().is_empty() {
            return Err(AppError::Validation("Company name cannot be empty!".to_owned()));
        }

        // Optional email validation
        if let Some(ref email) = input.email {
            if !email.trim().is_empty() && !self.is_valid_email(email) {
                return Err(AppError::Validation("Invalid email format!".to_owned()));
            }
        }

        // Optional phone validation (basic)
        if let Some(ref phone) = input.phone {
            if !phone.trim().is_empty() && !self.is_valid_phone(phone) {
                return Err(AppError::Validation("Invalid phone number format!".to_owned()));
            }
        }

        // Set default is_active if not provided
        let input_with_default = CreateCompanyInput {
            is_active: input.is_active.or(Some(true)),
            ..input
        };

        let company = self.repos.company.create(input_with_default).await?;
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

        // Optional email validation
        if let Some(ref email) = input.email {
            if !email.trim().is_empty() && !self.is_valid_email(email) {
                return Err(AppError::Validation("Invalid email format!".to_owned()));
            }
        }

        // Optional phone validation
        if let Some(ref phone) = input.phone {
            if !phone.trim().is_empty() && !self.is_valid_phone(phone) {
                return Err(AppError::Validation("Invalid phone number format!".to_owned()));
            }
        }

        let updated_company = self.repos.company.update(input).await?;
        Ok(updated_company)
    }

    // 4. Fetch Company By ID
    pub async fn fetch_company_by_id(&self, id: i32) -> AppResult<CompanyModel> {
        let company = self.repos.company.get_by_id(id).await?;

        match company {
            Some(c) => Ok(c),
            None => Err(AppError::NotFound("Company not found".to_owned())),
        }
    }

    // 5. Delete Company
    pub async fn delete_company(&self, id: i32) -> AppResult<()> {
        let result = self.repos.company.delete(id).await?;

        if result.rows_affected == 0 {
            return Err(AppError::NotFound("Company not found to delete".to_owned()));
        }

        Ok(())
    }

    // ---------- Private Helpers ----------

    fn is_valid_email(&self, email: &str) -> bool {
        // Simple email validation
        let trimmed = email.trim();
        trimmed.contains('@') && trimmed.contains('.') && trimmed.len() > 5
    }

    fn is_valid_phone(&self, phone: &str) -> bool {
        // Simple phone validation: digits, spaces, +, -, ()
        let trimmed = phone.trim();
        if trimmed.is_empty() {
            return true; // empty is allowed (optional field)
        }
        // Allow: +, digits, spaces, hyphens, parentheses, dots
        trimmed
            .chars()
            .all(|c| c.is_ascii_digit() || c == '+' || c == ' ' || c == '-' || c == '(' || c == ')' || c == '.')
            && trimmed.len() >= 7
    }
}