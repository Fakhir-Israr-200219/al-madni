use std::sync::Arc;
use db::RepoContainer;
use db::dtos::category::{CategoryFilterDto, CategoryResponseDto, CreateCategoryDto, UpdateCategoryDto};
use crate::error::{AppError, AppResult};

pub struct CategoryService {
    repos: Arc<RepoContainer>,
}

impl CategoryService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Create Category
    pub async fn create_category(&self, dto: CreateCategoryDto) -> AppResult<CategoryResponseDto> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation("Category name cannot be empty!".to_owned()));
        }

        let category = self.repos.category.create(dto).await?;
        Ok(CategoryResponseDto::from(category))
    }

    // 2. Fetch All Categories (with filters applied)
    pub async fn fetch_all_categories(&self, filter: Option<CategoryFilterDto>) -> AppResult<Vec<CategoryResponseDto>> {
        let mut categories = self.repos.category.get_all().await?;

        if let Some(f) = filter {
            // Search Filter
            if let Some(search_term) = f.search {
                let term = search_term.to_lowercase();
                if !term.trim().is_empty() {
                    categories.retain(|c| {
                        c.name.to_lowercase().contains(&term)
                            || c.description
                                .as_ref()
                                .map(|d| d.to_lowercase().contains(&term))
                                .unwrap_or(false)
                    });
                }
            }

            // Is Active Filter
            if let Some(active) = f.is_active {
                categories.retain(|c| c.is_active == active);
            }
        }

        let response_dtos = categories.into_iter().map(CategoryResponseDto::from).collect();
        Ok(response_dtos)
    }

    // 3. Fetch Category By ID
    pub async fn fetch_category_by_id(&self, id: i32) -> AppResult<CategoryResponseDto> {
        let category = self.repos.category.get_by_id(id).await?;

        match category {
            Some(c) => Ok(CategoryResponseDto::from(c)),
            None => Err(AppError::NotFound(format!("Category with ID {} not found", id))),
        }
    }

    // 4. Update Category
    pub async fn update_category(&self, dto: UpdateCategoryDto) -> AppResult<CategoryResponseDto> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation("Category name cannot be empty!".to_owned()));
        }

        let updated_category = self.repos.category.update(dto).await?;
        Ok(CategoryResponseDto::from(updated_category))
    }

    // 5. Delete Category
    pub async fn delete_category(&self, id: i32) -> AppResult<()> {
        let result = self.repos.category.delete(id).await?;

        if result.rows_affected == 0 {
            return Err(AppError::NotFound(format!("Category with ID {} not found to delete", id)));
        }

        Ok(())
    }
}