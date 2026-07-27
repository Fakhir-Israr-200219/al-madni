use crate::error::{AppError, AppResult};
use db::dtos::product::{
    CreateProductDto, ProductFilterDto, ProductResponseDto, UpdateProductDto,
};
use db::entities::product::Model as ProductModel;
use db::RepoContainer;
use std::sync::Arc;

pub struct ProductService {
    repos: Arc<RepoContainer>,
}

impl ProductService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Create Product
    pub async fn create_product(&self, dto: CreateProductDto) -> AppResult<ProductModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation(
                "Product name cannot be empty!".to_owned(),
            ));
        }

        if dto.selling_price < rust_decimal::Decimal::ZERO {
            return Err(AppError::Validation(
                "Selling price cannot be negative!".to_owned(),
            ));
        }

        let product = self.repos.product.create(dto).await?;
        Ok(product)
    }

    // 2. Fetch All Products with Filters
    pub async fn fetch_all_products(
        &self,
        filter: Option<ProductFilterDto>,
    ) -> AppResult<Vec<ProductResponseDto>> {
        let mut products = self.repos.product.get_all().await?;

        if let Some(f) = filter {
            // 1. Name Filter
            if let Some(name_term) = f.name {
                let term = name_term.to_lowercase();
                if !term.trim().is_empty() {
                    products.retain(|p| p.name.to_lowercase().contains(&term));
                }
            }

            // 2. SKU Filter
            if let Some(sku_term) = f.sku {
                let term = sku_term.to_lowercase();
                if !term.trim().is_empty() {
                    products.retain(|p| {
                        p.sku
                            .as_ref()
                            .map(|s| s.to_lowercase().contains(&term))
                            .unwrap_or(false)
                    });
                }
            }

            // 3. Is Active Filter
            if let Some(active) = f.is_active {
                products.retain(|p| p.is_active == active);
            }

            // 4. Single / Multiple Company IDs Filter
            if let Some(c_id) = f.company_id {
                products.retain(|p| p.company_id == Some(c_id));
            }
            if let Some(comp_ids) = f.company_ids {
                if !comp_ids.is_empty() {
                    products.retain(|p| {
                        p.company_id
                            .map(|id| comp_ids.contains(&id))
                            .unwrap_or(false)
                    });
                }
            }

            // 5. Single / Multiple Brand IDs Filter
            if let Some(b_id) = f.brand_id {
                products.retain(|p| p.brand_id == Some(b_id));
            }
            if let Some(b_ids) = f.brand_ids {
                if !b_ids.is_empty() {
                    products.retain(|p| p.brand_id.map(|id| b_ids.contains(&id)).unwrap_or(false));
                }
            }

            // 6. Single / Multiple Category IDs Filter
            if let Some(cat_id) = f.category_id {
                products.retain(|p| p.category_id == Some(cat_id));
            }
            if let Some(cat_ids) = f.category_ids {
                if !cat_ids.is_empty() {
                    products.retain(|p| {
                        p.category_id
                            .map(|id| cat_ids.contains(&id))
                            .unwrap_or(false)
                    });
                }
            }
        }

        Ok(products)
    }

    // 3. Fetch By ID
    pub async fn fetch_product_by_id(&self, id: i32) -> AppResult<ProductResponseDto> {
        let products = self.fetch_all_products(None).await?;

        products
            .into_iter()
            .find(|p| p.id == id)
            .ok_or_else(|| AppError::NotFound(format!("Product with ID {} not found", id)))
    }

    // 4. Update Product
    pub async fn update_product(&self, dto: UpdateProductDto) -> AppResult<ProductModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation(
                "Product name cannot be empty!".to_owned(),
            ));
        }

        if dto.selling_price < rust_decimal::Decimal::ZERO {
            return Err(AppError::Validation(
                "Selling price cannot be negative!".to_owned(),
            ));
        }

        let updated_product = self.repos.product.update(dto).await?;
        Ok(updated_product)
    }

    // 5. Delete Product
    pub async fn delete_product(&self, id: i32) -> AppResult<()> {
        let result = self.repos.product.delete(id).await?;

        if result.rows_affected == 0 {
            return Err(AppError::NotFound(format!(
                "Product with ID {} not found to delete",
                id
            )));
        }

        Ok(())
    }
}