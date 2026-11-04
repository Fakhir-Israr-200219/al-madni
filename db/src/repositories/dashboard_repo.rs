use sea_orm::prelude::Decimal;
use sea_orm::{
    DatabaseConnection, FromQueryResult, JoinType, QueryOrder, QuerySelect, RelationTrait,
    prelude::*,
};

use crate::dtos::dashboard::{ChartDataDto};
use crate::entities::brand::Column as BrandColumn;
use crate::entities::category::Column as CategoryColumn;
use crate::entities::company::Column as CompanyColumn;
use crate::entities::customer::{
    Column as CustomerColumn, Entity as Customer, Relation as CustomerRelation,
};
use crate::entities::employee::Column as EmployeeColumn;
use crate::entities::invoice::{
    Column as InvoiceColumn, Entity as Invoice, Relation as InvoiceRelation,
};
use crate::entities::invoice_item::{
    Column as ItemColumn, Entity as InvoiceItem, Relation as ItemRelation,
};
use crate::entities::product::{
    Column as ProductColumn, Entity as Product, Relation as ProductRelation,
};
use chrono::{Datelike, Duration, Utc};
// Struct jo query result ko map karega
#[derive(Debug, FromQueryResult)]
pub struct GroupedChartData {
    pub label: String,
    pub value: f64,
}

pub struct DashboardRepository {
    db: DatabaseConnection,
}

impl DashboardRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    pub fn get_db(&self) -> &DatabaseConnection {
        &self.db
    }

    // ✅ 1. Employee with Most Sales
    pub async fn get_top_employees_sales(&self) -> Result<ChartDataDto, DbErr> {
        let results = Invoice::find()
            .select_only()
            .column_as(EmployeeColumn::Name, "label")
            .column_as(InvoiceColumn::GrandTotal.sum().cast_as("REAL"), "value")
            .join(JoinType::InnerJoin, InvoiceRelation::Employee.def())
            .group_by(EmployeeColumn::Id)
            .group_by(EmployeeColumn::Name)
            .order_by_desc(InvoiceColumn::GrandTotal.sum())
            .limit(5)
            .into_model::<GroupedChartData>()
            .all(&self.db)
            .await?;

        Ok(ChartDataDto {
            labels: results.iter().map(|r| r.label.clone()).collect(),
            series: results.iter().map(|r| r.value).collect(),
        })
    }

    // ✅ 2. Employee with Most Debt (Due)
    pub async fn get_top_employees_debt(&self) -> Result<ChartDataDto, DbErr> {
        let results = Invoice::find()
            .select_only()
            .column_as(EmployeeColumn::Name, "label")
            .column_as(InvoiceColumn::DueAmount.sum().cast_as("REAL"), "value")
            .join(JoinType::InnerJoin, InvoiceRelation::Employee.def())
            .filter(InvoiceColumn::DueAmount.gt(Decimal::ZERO)) // Sirf due wale
            .group_by(EmployeeColumn::Id)
            .group_by(EmployeeColumn::Name)
            .order_by_desc(InvoiceColumn::DueAmount.sum())
            .limit(5)
            .into_model::<GroupedChartData>()
            .all(&self.db)
            .await?;

        Ok(ChartDataDto {
            labels: results.iter().map(|r| r.label.clone()).collect(),
            series: results.iter().map(|r| r.value).collect(),
        })
    }
    // ✅ 3. Product with Most Sales
    pub async fn get_top_products_sales(&self) -> Result<ChartDataDto, DbErr> {
        let results = InvoiceItem::find()
            .select_only()
            .column_as(ProductColumn::Name, "label")
            // Hum Product ka total subtotal (revenue) sum kar rahe hain
            .column_as(ItemColumn::Subtotal.sum().cast_as("REAL"), "value")
            .join(JoinType::InnerJoin, ItemRelation::Product.def())
            .group_by(ProductColumn::Id)
            .group_by(ProductColumn::Name)
            .order_by_desc(ItemColumn::Subtotal.sum())
            .limit(5)
            .into_model::<GroupedChartData>()
            .all(&self.db)
            .await?;

        Ok(ChartDataDto {
            labels: results.iter().map(|r| r.label.clone()).collect(),
            series: results.iter().map(|r| r.value).collect(),
        })
    }
    // ✅ 4. Most Sale Brand
    pub async fn get_top_brands_sales(&self) -> Result<ChartDataDto, DbErr> {
        let results = InvoiceItem::find()
            .select_only()
            .column_as(BrandColumn::Name, "label")
            .column_as(ItemColumn::Subtotal.sum().cast_as("REAL"), "value")
            // Join InvoiceItem -> Product
            .join(JoinType::InnerJoin, ItemRelation::Product.def())
            // Join Product -> Brand
            .join(JoinType::InnerJoin, ProductRelation::Brand.def())
            .group_by(BrandColumn::Id)
            .group_by(BrandColumn::Name)
            .order_by_desc(ItemColumn::Subtotal.sum())
            .limit(5)
            .into_model::<GroupedChartData>()
            .all(&self.db)
            .await?;

        Ok(ChartDataDto {
            labels: results.iter().map(|r| r.label.clone()).collect(),
            series: results.iter().map(|r| r.value).collect(),
        })
    }

    // ✅ 5. Most Sale Category
    pub async fn get_top_categories_sales(&self) -> Result<ChartDataDto, DbErr> {
        let results = InvoiceItem::find()
            .select_only()
            .column_as(CategoryColumn::Name, "label")
            .column_as(ItemColumn::Subtotal.sum().cast_as("REAL"), "value")
            .join(JoinType::InnerJoin, ItemRelation::Product.def())
            .join(JoinType::InnerJoin, ProductRelation::Category.def())
            .group_by(CategoryColumn::Id)
            .group_by(CategoryColumn::Name)
            .order_by_desc(ItemColumn::Subtotal.sum())
            .limit(5)
            .into_model::<GroupedChartData>()
            .all(&self.db)
            .await?;

        Ok(ChartDataDto {
            labels: results.iter().map(|r| r.label.clone()).collect(),
            series: results.iter().map(|r| r.value).collect(),
        })
    }

    // ✅ 6. Most Sale Company
    pub async fn get_top_companies_sales(&self) -> Result<ChartDataDto, DbErr> {
        let results = InvoiceItem::find()
            .select_only()
            .column_as(CompanyColumn::Name, "label")
            .column_as(ItemColumn::Subtotal.sum().cast_as("REAL"), "value")
            .join(JoinType::InnerJoin, ItemRelation::Product.def())
            .join(JoinType::InnerJoin, ProductRelation::Company.def())
            .group_by(CompanyColumn::Id)
            .group_by(CompanyColumn::Name)
            .order_by_desc(ItemColumn::Subtotal.sum())
            .limit(5)
            .into_model::<GroupedChartData>()
            .all(&self.db)
            .await?;

        Ok(ChartDataDto {
            labels: results.iter().map(|r| r.label.clone()).collect(),
            series: results.iter().map(|r| r.value).collect(),
        })
    }
    // ✅ 7. Employee with Most Customers
    pub async fn get_top_employees_customers(&self) -> Result<ChartDataDto, DbErr> {
        let results = Customer::find()
            .select_only()
            .column_as(EmployeeColumn::Name, "label")
            // Customer table se count nikal rahe hain
            .column_as(CustomerColumn::Id.count().cast_as("REAL"), "value")
            .join(JoinType::InnerJoin, CustomerRelation::Employee.def())
            .group_by(EmployeeColumn::Id)
            .group_by(EmployeeColumn::Name)
            .order_by_desc(CustomerColumn::Id.count())
            .limit(5)
            .into_model::<GroupedChartData>()
            .all(&self.db)
            .await?;

        Ok(ChartDataDto {
            labels: results.iter().map(|r| r.label.clone()).collect(),
            series: results.iter().map(|r| r.value).collect(),
        })
    }
    // ✅ 8. Most Unpaid Customers
    pub async fn get_top_unpaid_customers(&self) -> Result<ChartDataDto, DbErr> {
        let results = Invoice::find()
            .select_only()
            .column_as(CustomerColumn::Name, "label")
            .column_as(InvoiceColumn::DueAmount.sum().cast_as("REAL"), "value")
            // Invoice ko Customer se join karein
            .join(
                JoinType::InnerJoin,
                crate::entities::invoice::Relation::Customer.def(),
            )
            .filter(InvoiceColumn::DueAmount.gt(Decimal::ZERO)) // Sirf jinka due bacha hai
            .group_by(CustomerColumn::Id)
            .group_by(CustomerColumn::Name)
            .order_by_desc(InvoiceColumn::DueAmount.sum())
            .limit(5)
            .into_model::<GroupedChartData>()
            .all(&self.db)
            .await?;

        Ok(ChartDataDto {
            labels: results.iter().map(|r| r.label.clone()).collect(),
            series: results.iter().map(|r| r.value).collect(),
        })
    }
    // ✅ Get Dashboard Stats (Cards ke liye)
    // db/src/repositories/dashboard_repo.rs

    // ... baaki imports

    
    pub async fn get_dashboard_stats(&self) -> Result<crate::dtos::dashboard::DashboardStatsDto, DbErr> {
        #[derive(Debug, FromQueryResult)]
        struct SumResult { total: Option<f64> }

        let now = Utc::now();
        
        // --- Current Month Dates ---
        let start_of_month = chrono::NaiveDate::from_ymd_opt(now.year(), now.month(), 1)
            .unwrap()
            .and_hms_opt(0, 0, 0)
            .unwrap();

        // --- Previous Month Dates ---
        let prev_month_date = if now.month() == 1 {
            chrono::NaiveDate::from_ymd_opt(now.year() - 1, 12, 1).unwrap()
        } else {
            chrono::NaiveDate::from_ymd_opt(now.year(), now.month() - 1, 1).unwrap()
        };
        let start_of_prev_month = prev_month_date.and_hms_opt(0, 0, 0).unwrap();
        let end_of_prev_month = start_of_month; // Current month ka start = pichhle month ka end

        // 1. Current Available Stock
        let stock = Product::find()
            .select_only()
            .column_as(ProductColumn::Quantity.sum().cast_as("REAL"), "total")
            .into_model::<SumResult>()
            .one(&self.db)
            .await?
            .unwrap_or(SumResult { total: Some(0.0) })
            .total.unwrap_or(0.0);

        // 2. Current Dues
        let dues = Invoice::find()
            .select_only()
            .column_as(InvoiceColumn::DueAmount.sum().cast_as("REAL"), "total")
            .into_model::<SumResult>()
            .one(&self.db)
            .await?
            .unwrap_or(SumResult { total: Some(0.0) })
            .total.unwrap_or(0.0);

        // 3. This Month Sales
        let month_sales = Invoice::find()
            .select_only()
            .column_as(InvoiceColumn::GrandTotal.sum().cast_as("REAL"), "total")
            .filter(InvoiceColumn::CreatedAt.gte(start_of_month))
            .into_model::<SumResult>()
            .one(&self.db)
            .await?
            .unwrap_or(SumResult { total: Some(0.0) })
            .total.unwrap_or(0.0);

        // 4. ✅ NEW: Previous Month Sales (Trend ke liye)
        let prev_month_sales = Invoice::find()
            .select_only()
            .column_as(InvoiceColumn::GrandTotal.sum().cast_as("REAL"), "total")
            .filter(InvoiceColumn::CreatedAt.gte(start_of_prev_month))
            .filter(InvoiceColumn::CreatedAt.lt(end_of_prev_month))
            .into_model::<SumResult>()
            .one(&self.db)
            .await?
            .unwrap_or(SumResult { total: Some(0.0) })
            .total.unwrap_or(0.0);

        // 5. Last Day Sale
        let yesterday_start = (now - Duration::days(1)).date_naive().and_hms_opt(0, 0, 0).unwrap();
        let yesterday_end = now.date_naive().and_hms_opt(0, 0, 0).unwrap();
        let last_day_sale = Invoice::find()
            .select_only()
            .column_as(InvoiceColumn::GrandTotal.sum().cast_as("REAL"), "total")
            .filter(InvoiceColumn::CreatedAt.gte(yesterday_start))
            .filter(InvoiceColumn::CreatedAt.lt(yesterday_end))
            .into_model::<SumResult>()
            .one(&self.db)
            .await?
            .unwrap_or(SumResult { total: Some(0.0) })
            .total.unwrap_or(0.0);

        // 6. Total Customers
        let total_customers = Customer::find().count(&self.db).await? as i64;

        Ok(crate::dtos::dashboard::DashboardStatsDto {
            current_stock: stock,
            this_month_sales: month_sales,
            previous_month_sales: prev_month_sales, // ✅ NEW
            current_dues: dues,
            last_day_sale,
            total_customers,
        })
    }
}
