use std::sync::Arc;
use db::RepoContainer;
use db::entities::category::Model as CategoryModel;
use db::repositories::category_repo::{CreateCategoryInput, UpdateCategoryInput};
use crate::dtos::category::{CategoryFilterDto, CreateCategoryDto, UpdateCategoryDto};
use crate::error::{AppError, AppResult};

pub struct CategoryService {
    repos: Arc<RepoContainer>,
}

impl CategoryService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Create Category
    pub async fn create_category(&self, dto: CreateCategoryDto) -> AppResult<CategoryModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation("Category name cannot be empty!".to_owned()));
        }

        let input = CreateCategoryInput {
            name: dto.name,
            description: dto.description,
            is_active: dto.is_active,
        };

        let category = self.repos.category.create(input).await?; // `?` handles DbErr -> AppError::Database automatically
        Ok(category)
    }

    // 2. Fetch All Categories (with filters applied)
    pub async fn fetch_all_categories(&self, filter: Option<CategoryFilterDto>) -> AppResult<Vec<CategoryModel>> {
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

        Ok(categories)
    }

    // 3. Fetch Category By ID
    pub async fn fetch_category_by_id(&self, id: i32) -> AppResult<CategoryModel> {
        let category = self.repos.category.get_by_id(id).await?;

        match category {
            Some(c) => Ok(c),
            None => Err(AppError::NotFound(format!("Category with ID {} not found", id))),
        }
    }

    // 4. Update Category
    pub async fn update_category(&self, dto: UpdateCategoryDto) -> AppResult<CategoryModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation("Category name cannot be empty!".to_owned()));
        }

        let input = UpdateCategoryInput {
            id: dto.id,
            name: dto.name,
            description: dto.description,
            is_active: dto.is_active,
        };

        let updated_category = self.repos.category.update(input).await?;
        Ok(updated_category)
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