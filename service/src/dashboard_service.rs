use crate::error::AppResult;
use db::RepoContainer;
use db::dtos::dashboard::{DashboardOverviewDto, DashboardChartsDto};
use std::sync::Arc;

pub struct DashboardService {
    repos: Arc<RepoContainer>,
}

impl DashboardService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    pub async fn get_dashboard_overview(&self) -> AppResult<DashboardOverviewDto> {
        // 1. Stats
        let stats = self.repos.dashboard.get_dashboard_stats().await?;

        // 2. Charts
        let most_sales_employee = self.repos.dashboard.get_top_employees_sales().await?;
        let most_debt_employee = self.repos.dashboard.get_top_employees_debt().await?;
        let most_sale_product = self.repos.dashboard.get_top_products_sales().await?;
        let most_sale_brand = self.repos.dashboard.get_top_brands_sales().await?;
        let most_sale_category = self.repos.dashboard.get_top_categories_sales().await?;
        let most_sale_company = self.repos.dashboard.get_top_companies_sales().await?;
        let most_customers_employee = self.repos.dashboard.get_top_employees_customers().await?;
        let most_unpaid_customers = self.repos.dashboard.get_top_unpaid_customers().await?;

        let charts = DashboardChartsDto {
            most_sales_employee,
            most_debt_employee,
            most_sale_product,
            most_sale_brand,
            most_sale_category,
            most_sale_company,
            most_customers_employee,
            most_unpaid_customers,
        };

        Ok(DashboardOverviewDto { stats, charts })
    }
}