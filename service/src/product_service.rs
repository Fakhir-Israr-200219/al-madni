use crate::dtos::product::{CreateProductDto, ProductFilterDto, UpdateProductDto};
use crate::error::{AppError, AppResult};
use db::RepoContainer;
use db::entities::product::Model as ProductModel;
use db::repositories::product_repo::{CreateProductInput, UpdateProductInput};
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

    // 2. Fetch All Products with Filters (name, sku, is_active, company_id, brand_id, category_id)
    pub async fn fetch_all_products(
        &self,
        filter: Option<ProductFilterDto>,
    ) -> AppResult<Vec<ProductModel>> {
        let mut products = self.repos.product.get_all().await?;

        if let Some(f) = filter {
            // 1. Name Filter (Case-insensitive substring)
            if let Some(name_term) = f.name {
                let term = name_term.to_lowercase();
                if !term.trim().is_empty() {
                    products.retain(|p| p.name.to_lowercase().contains(&term));
                }
            }

            // 2. SKU Filter (Case-insensitive substring match)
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

            // 4. Multiple Company IDs Filter
            if let Some(comp_ids) = f.company_ids {
                if !comp_ids.is_empty() {
                    products.retain(|p| {
                        p.company_id
                            .map(|id| comp_ids.contains(&id))
                            .unwrap_or(false)
                    });
                }
            }

            // 5. Multiple Brand IDs Filter
            if let Some(b_ids) = f.brand_ids {
                if !b_ids.is_empty() {
                    products.retain(|p| p.brand_id.map(|id| b_ids.contains(&id)).unwrap_or(false));
                }
            }

            // 6. Multiple Category IDs Filter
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
    pub async fn fetch_product_by_id(&self, id: i32) -> AppResult<ProductModel> {
        let product = self.repos.product.get_by_id(id).await?;

        match product {
            Some(p) => Ok(p),
            None => Err(AppError::NotFound(format!(
                "Product with ID {} not found",
                id
            ))),
        }
    }

    // 4. Fast Barcode Lookup for POS Scanner
    pub async fn fetch_by_barcode(&self, barcode: &str) -> AppResult<ProductModel> {
        if barcode.trim().is_empty() {
            return Err(AppError::Validation(
                "Barcode search query is empty!".to_owned(),
            ));
        }

        let product = self.repos.product.get_by_barcode(barcode).await?;

        match product {
            Some(p) => Ok(p),
            None => Err(AppError::NotFound(format!(
                "No product found with barcode '{}'",
                barcode
            ))),
        }
    }

    // 5. Update Product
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

        // Note: Repo `update` method internally handles `updated_at = Utc::now()`
        let updated_product = self.repos.product.update(input).await?;
        Ok(updated_product)
    }

    // 6. Delete Product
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
