use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ChartDataDto {
    pub labels: Vec<String>,
    pub series: Vec<f64>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DashboardChartsDto {
    pub most_sales_employee: ChartDataDto,
    pub most_debt_employee: ChartDataDto,
    pub most_sale_product: ChartDataDto,
    pub most_sale_brand: ChartDataDto,
    pub most_sale_category: ChartDataDto,
    pub most_sale_company: ChartDataDto,
    pub most_customers_employee: ChartDataDto,
    pub most_unpaid_customers: ChartDataDto,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DashboardStatsDto {
    pub current_stock: f64,
    pub this_month_sales: f64,
    pub previous_month_sales: f64, // ✅ NEW: Trend calculate karne ke liye
    pub current_dues: f64,
    pub last_day_sale: f64,
    pub total_customers: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DashboardOverviewDto {
    pub stats: DashboardStatsDto,
    pub charts: DashboardChartsDto,
}