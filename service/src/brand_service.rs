use std::sync::Arc;
use db::RepoContainer;
use db::dtos::brand::{CreateBrandInput, UpdateBrandInput, BrandFilterInput, BrandWithCompanyDto};
use crate::error::{AppResult, AppError};

pub struct BrandService {
    repos: Arc<RepoContainer>,
}

impl BrandService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Create Brand with Validation
    pub async fn create_brand(&self, input: CreateBrandInput) -> AppResult<BrandWithCompanyDto> {
        println!("Service: Registering new brand: {}", input.name);

        if input.name.trim().is_empty() {
            return Err(AppError::Validation("Brand name cannot be empty!".to_owned()));
        }

        let brand = self.repos.brand.create(input).await?;
        self.fetch_brand_by_id(brand.id).await
    }

    // 2. Fetch All Brands with Fine-Grained Field Filtering
    pub async fn fetch_all_brands(&self, filter: Option<BrandFilterInput>) -> AppResult<Vec<BrandWithCompanyDto>> {
        let raw_brands = self.repos.brand.get_all().await?;

        let mut brands: Vec<BrandWithCompanyDto> = raw_brands
            .into_iter()
            .map(|(b, c)| BrandWithCompanyDto {
                id: b.id,
                name: b.name,
                description: b.description,
                is_active: b.is_active,
                company_id: b.company_id,
                company_name: c.map(|comp| comp.name),
                created_at: b.created_at,
                updated_at: b.updated_at,
            })
            .collect();

        // Application Service Level Filters Execution
        if let Some(f) = filter {
            // 1. General Global Search (Name, Description, or Company Name match)
            if let Some(search_term) = f.search {
                let term = search_term.to_lowercase();
                if !term.trim().is_empty() {
                    brands.retain(|b| {
                        b.name.to_lowercase().contains(&term)
                            || b.description
                                .as_ref()
                                .map(|d| d.to_lowercase().contains(&term))
                                .unwrap_or(false)
                            || b.company_name
                                .as_ref()
                                .map(|cn| cn.to_lowercase().contains(&term))
                                .unwrap_or(false)
                    });
                }
            }

            // 2. Specific Brand Name Filter
            if let Some(name_filter) = f.name {
                let term = name_filter.to_lowercase();
                if !term.trim().is_empty() {
                    brands.retain(|b| b.name.to_lowercase().contains(&term));
                }
            }

            // 3. Specific Description Filter
            if let Some(desc_filter) = f.description {
                let term = desc_filter.to_lowercase();
                if !term.trim().is_empty() {
                    brands.retain(|b| {
                        b.description
                            .as_ref()
                            .map(|d| d.to_lowercase().contains(&term))
                            .unwrap_or(false)
                    });
                }
            }

            // 4. Specific Company Name Filter (Alag Company Name Filter)
            if let Some(company_name_filter) = f.company_name {
                let term = company_name_filter.to_lowercase();
                if !term.trim().is_empty() {
                    brands.retain(|b| {
                        b.company_name
                            .as_ref()
                            .map(|cn| cn.to_lowercase().contains(&term))
                            .unwrap_or(false)
                    });
                }
            }

            // 5. Active/Inactive Status Filter
            if let Some(active) = f.is_active {
                brands.retain(|b| b.is_active == active);
            }

            // 6. Specific Company ID Filter
            if let Some(comp_id) = f.company_id {
                brands.retain(|b| b.company_id == comp_id);
            }
        }

        Ok(brands)
    }

    // 3. Fetch Brand By ID
    pub async fn fetch_brand_by_id(&self, id: i32) -> AppResult<BrandWithCompanyDto> {
        let result = self.repos.brand.get_by_id(id).await?;

        match result {
            Some((b, c)) => Ok(BrandWithCompanyDto {
                id: b.id,
                name: b.name,
                description: b.description,
                is_active: b.is_active,
                company_id: b.company_id,
                company_name: c.map(|comp| comp.name),
                created_at: b.created_at,
                updated_at: b.updated_at,
            }),
            None => Err(AppError::NotFound("Brand not found".to_owned())),
        }
    }

    // 4. Update Brand with Validation
    pub async fn update_brand(&self, input: UpdateBrandInput) -> AppResult<BrandWithCompanyDto> {
        if input.name.trim().is_empty() {
            return Err(AppError::Validation("Brand name cannot be empty!".to_owned()));
        }

        let updated_brand = self.repos.brand.update(input).await?;
        self.fetch_brand_by_id(updated_brand.id).await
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