use crate::dtos::product::{
    CreateProductDto, ProductFilterDto, ProductResponseDto, UpdateProductDto,
};
use crate::error::{AppError, AppResult};
use db::entities::product::Model as ProductModel;
use db::repositories::product_repo::{CreateProductInput, UpdateProductInput};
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

        let input = CreateProductInput {
            name: dto.name,
            sku: dto.sku,
            barcode: dto.barcode,
            description: dto.description,
            cost_price: dto.cost_price,
            selling_price: dto.selling_price,
            quantity: dto.quantity,
            min_stock_alert: dto.min_stock_alert,
            unit: dto.unit,
            image_url: dto.image_url,
            is_active: dto.is_active,
            brand_id: dto.brand_id,
            company_id: dto.company_id,
            category_id: dto.category_id,
        };

        let product = self.repos.product.create(input).await?;
        Ok(product)
    }

    // 2. Fetch All Products with Filters and Joined Names (Single Query DB High Performance)
    pub async fn fetch_all_products(
        &self,
        filter: Option<ProductFilterDto>,
    ) -> AppResult<Vec<ProductResponseDto>> {
        // Repo ke join-based get_all se single-query data fetch ho raha hai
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

        // Response DTO mapping (Ab DB calls loop ke andar nahi hain)
        let response_dtos = products
            .into_iter()
            .map(|p| ProductResponseDto {
                id: p.id,
                name: p.name,
                sku: p.sku,
                barcode: p.barcode,
                description: p.description,
                cost_price: p.cost_price,
                selling_price: p.selling_price,
                quantity: p.quantity,
                min_stock_alert: p.min_stock_alert,
                unit: p.unit,
                image_url: p.image_url,
                is_active: p.is_active,
                brand_id: p.brand_id,
                company_id: p.company_id,
                category_id: p.category_id,
                brand_name: p.brand_name,
                company_name: p.company_name,
                category_name: p.category_name,
                created_at: p.created_at.to_string(),
                updated_at: p.updated_at.map(|dt| dt.to_string()),
            })
            .collect();

        Ok(response_dtos)
    }

    // 3. Fetch By ID (Filters through joined items or base list)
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

        let input = UpdateProductInput {
            id: dto.id,
            name: dto.name,
            sku: dto.sku,
            barcode: dto.barcode,
            description: dto.description,
            cost_price: dto.cost_price,
            selling_price: dto.selling_price,
            quantity: dto.quantity,
            min_stock_alert: dto.min_stock_alert,
            unit: dto.unit,
            image_url: dto.image_url,
            is_active: dto.is_active,
            brand_id: dto.brand_id,
            company_id: dto.company_id,
            category_id: dto.category_id,
        };

        let updated_product = self.repos.product.update(input).await?;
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