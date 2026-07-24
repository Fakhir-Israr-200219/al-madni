use std::sync::Arc;
use db::RepoContainer;
use db::entities::brand::Model as BrandModel;
use db::repositories::brand_repo::{CreateBrandInput, UpdateBrandInput};
use crate::error::{AppResult, AppError};
use serde::Deserialize;

// Get All Brands ke filters ke liye DTO
#[derive(Deserialize, Default)]
pub struct BrandFilterInput {
    pub search: Option<String>,       // Name ya description match karne ke liye
    pub is_active: Option<bool>,      // Active / Inactive brands filter
    pub company_id: Option<i32>,     // Specific company ke brands filter
}

pub struct BrandService {
    repos: Arc<RepoContainer>,
}

impl BrandService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Create Brand
    pub async fn create_brand(&self, input: CreateBrandInput) -> AppResult<BrandModel> {
        println!("Service: Registering new brand: {}", input.name);

        if input.name.trim().is_empty() {
            return Err(AppError::Validation("Brand name cannot be empty!".to_owned()));
        }

        let brand = self.repos.brand.create(input).await?;
        Ok(brand)
    }

    // 2. Fetch All Brands (with filters)
    pub async fn fetch_all_brands(&self, filter: Option<BrandFilterInput>) -> AppResult<Vec<BrandModel>> {
        let mut brands = self.repos.brand.get_all().await?;

        // Filtering logic applied in service layer
        if let Some(f) = filter {
            // Search Filter (Name ya Description match kare ga)
            if let Some(search_term) = f.search {
                let term = search_term.to_lowercase();
                if !term.trim().is_empty() {
                    brands.retain(|b| {
                        b.name.to_lowercase().contains(&term)
                            || b.description
                                .as_ref()
                                .map(|d| d.to_lowercase().contains(&term))
                                .unwrap_or(false)
                    });
                }
            }

            // Is Active Filter
            if let Some(active) = f.is_active {
                brands.retain(|b| b.is_active == active);
            }

            // Company ID Filter
            if let Some(comp_id) = f.company_id {
                brands.retain(|b| b.company_id == comp_id);
            }
        }

        Ok(brands)
    }

    // 3. Fetch Brand By ID
    pub async fn fetch_brand_by_id(&self, id: i32) -> AppResult<BrandModel> {
        let brand = self.repos.brand.get_by_id(id).await?;

        match brand {
            Some(b) => Ok(b),
            None => Err(AppError::NotFound("Brand not found".to_owned())),
        }
    }

    // 4. Update Brand
    pub async fn update_brand(&self, input: UpdateBrandInput) -> AppResult<BrandModel> {
        if input.name.trim().is_empty() {
            return Err(AppError::Validation("Brand name cannot be empty!".to_owned()));
        }

        let updated_brand = self.repos.brand.update(input).await?;
        Ok(updated_brand)
    }

    // 5. Delete Brand
    pub async fn delete_brand(&self, id: i32) -> AppResult<()> {
        let result = self.repos.brand.delete(id).await?;

        if result.rows_affected == 0 {
            return Err(AppError::NotFound("Brand not found to delete".to_owned()));
        }

        Ok(())
    }
}