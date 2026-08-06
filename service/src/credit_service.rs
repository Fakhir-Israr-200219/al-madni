use db::RepoContainer;
use db::dtos::credit::{
    CreateCreditDto, CreditResponseDto, CreditWithDetailsDto, UpdateCreditDto,
};
use db::entities::credit::Model as CreditModel;
use std::sync::Arc;
use crate::error::{AppResult}; // 👈 Aap ki AppResult yahan import ho

pub struct CreditService {
    repos: Arc<RepoContainer>,
}

impl CreditService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // Helper: CreditModel ko CreditResponseDto mein map karne ke liye
    fn map_to_response_dto(model: CreditModel) -> CreditResponseDto {
        CreditResponseDto {
            id: model.id,
            customer_id: model.customer_id,
            employee_id: model.employee_id,
            invoice_id: model.invoice_id,
            total_invoice_amount: model.total_invoice_amount,
            balance: model.balance,
            current_paid_amount: model.current_paid_amount,
            created_at: model.created_at.to_string(),
            updated_at: model.updated_at.map(|dt| dt.to_string()),
        }
    }

    pub async fn create_credit(&self, dto: CreateCreditDto) -> AppResult<CreditResponseDto> {
        let db = self.repos.credit.get_db();
        let created_model = self.repos.credit.create(db, dto).await?; // 👈 ? auto-converts DbErr to AppError
        Ok(Self::map_to_response_dto(created_model))
    }

    pub async fn get_credit_by_id(&self, id: i32) -> AppResult<Option<CreditResponseDto>> {
        let result = self.repos.credit.get_by_id(id).await?;
        Ok(result.map(Self::map_to_response_dto))
    }

    pub async fn get_all_credits_with_details(&self) -> AppResult<Vec<CreditWithDetailsDto>> {
        let list = self.repos.credit.get_all_with_details().await?;
        Ok(list)
    }

    pub async fn get_credit_by_id_with_details(
        &self,
        id: i32,
    ) -> AppResult<Option<CreditWithDetailsDto>> {
        let result = self.repos.credit.get_by_id_with_details(id).await?;
        Ok(result)
    }

    pub async fn get_credits_by_customer_id(
        &self,
        customer_id: i32,
    ) -> AppResult<Vec<CreditResponseDto>> {
        let models = self.repos.credit.get_by_customer_id(customer_id).await?;
        Ok(models.into_iter().map(Self::map_to_response_dto).collect())
    }

    pub async fn get_credit_by_invoice_id(
        &self,
        invoice_id: i32,
    ) -> AppResult<Option<CreditResponseDto>> {
        let result = self.repos.credit.get_by_invoice_id(invoice_id).await?;
        Ok(result.map(Self::map_to_response_dto))
    }

    pub async fn update_credit(&self, dto: UpdateCreditDto) -> AppResult<CreditResponseDto> {
        let updated_model = self.repos.credit.update(dto).await?;
        Ok(Self::map_to_response_dto(updated_model))
    }

    pub async fn delete_credit(&self, id: i32) -> AppResult<u64> {
        let res = self.repos.credit.delete(id).await?;
        Ok(res.rows_affected)
    }

    pub async fn delete_credits_by_invoice_id(
        &self,
        invoice_id: i32,
    ) -> AppResult<u64> {
        let res = self.repos.credit.delete_by_invoice_id(invoice_id).await?;
        Ok(res.rows_affected)
    }

    pub async fn delete_credits_by_customer_id(
        &self,
        customer_id: i32,
    ) -> AppResult<u64> {
        let res = self.repos.credit.delete_by_customer_id(customer_id).await?;
        Ok(res.rows_affected)
    }
}