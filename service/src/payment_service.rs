use chrono::NaiveDate;
use db::RepoContainer;
use db::dtos::invoice::UpdateInvoiceDto;
use db::dtos::payment::{
    CreatePaymentDto, PaymentFilterDto, PaymentResponseDto, UpdatePaymentDto,
};
use db::entities::payment::Model as PaymentModel;
use sea_orm::prelude::Decimal;
use std::collections::HashMap;
use std::sync::Arc;
use crate::error::{AppError, AppResult};

pub struct PaymentService {
    repos: Arc<RepoContainer>,
}

impl PaymentService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // =====================================================
    // Helper: PaymentModel -> PaymentResponseDto
    // =====================================================
    fn map_to_response_dto(model: PaymentModel) -> PaymentResponseDto {
        PaymentResponseDto {
            id: model.id,
            invoice_id: model.invoice_id,
            customer_id: model.customer_id,
            employee_id: model.employee_id,
            amount: model.amount,
            payment_method: model.payment_method,
            payment_date: model.payment_date,
            note: model.note,
            created_at: model.created_at,
            updated_at: model.updated_at,
            customer_name: None,
            employee_name: None,
            invoice_number: None,
        }
    }

    // =====================================================
    // CORE: Invoice status recalculate (paid / partial)
    // =====================================================
    async fn recalculate_invoice_status(&self, invoice_id: i32) -> AppResult<()> {
        // 1. Invoice fetch
        let invoice = self
            .repos
            .invoice
            .get_by_id(invoice_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("Invoice {} not found", invoice_id)))?;

        // 2. Us invoice ke saare payments ka sum
        let payments = self.repos.payment.get_by_invoice_id(invoice_id).await?;
        let paid: Decimal = payments.iter().map(|p| p.amount).sum();

        // 3. Naya status decide
        let new_status = if paid >= invoice.grand_total {
            "paid"
        } else if paid > Decimal::ZERO {
            "partial"
        } else {
            "partial"
        };

        // 4. Due amount calculate
        let due_amount = if invoice.grand_total > paid {
            invoice.grand_total - paid
        } else {
            Decimal::ZERO
        };

        // 5. Invoice update — existing `update(UpdateInvoiceDto)` use karo
        let update_dto = UpdateInvoiceDto {
            id: invoice.id,
            invoice_number: invoice.invoice_number,
            company_id: invoice.company_id, // ✅ Add kiya (Required field)
            customer_id: invoice.customer_id,
            employee_id: invoice.employee_id,
            total_amount: invoice.total_amount,
            discount_amount: Some(invoice.discount_amount),
            tax_amount: Some(invoice.tax_amount),
            grand_total: invoice.grand_total,
            due_amount: Some(due_amount),
            status: new_status.to_string(),
            created_at: None,
            items: None, // ✅ items touch nahi karne
        };

        self.repos.invoice.update(update_dto).await?;

        Ok(())
    }

    // =====================================================
    // 1. Record Payment
    // =====================================================
    pub async fn record_payment(&self, dto: CreatePaymentDto) -> AppResult<PaymentResponseDto> {
        if dto.amount <= Decimal::ZERO {
            return Err(AppError::Validation(
                "Amount must be greater than zero".into(),
            ));
        }
        if dto.employee_id <= 0 {
            return Err(AppError::Validation("Invalid employee ID".into()));
        }
        if dto.invoice_id <= 0 {
            return Err(AppError::Validation("Invalid invoice ID".into()));
        }
        if dto.payment_method.trim().is_empty() {
            return Err(AppError::Validation("Payment method is required".into()));
        }

        let _ = self
            .repos
            .invoice
            .get_by_id(dto.invoice_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("Invoice {} not found", dto.invoice_id)))?;

        let db = self.repos.payment.get_db();
        let created = self.repos.payment.create(db, dto).await?;

        self.recalculate_invoice_status(created.invoice_id).await?;

        Ok(Self::map_to_response_dto(created))
    }

    // =====================================================
    // 2. Update Payment
    // =====================================================
    pub async fn update_payment(&self, dto: UpdatePaymentDto) -> AppResult<PaymentResponseDto> {
        let existing = self
            .repos
            .payment
            .get_by_id(dto.id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("Payment {} not found", dto.id)))?;

        if let Some(amount) = dto.amount {
            if amount <= Decimal::ZERO {
                return Err(AppError::Validation(
                    "Amount must be greater than zero".into(),
                ));
            }
        }

        let updated = self.repos.payment.update(dto).await?;

        self.recalculate_invoice_status(existing.invoice_id).await?;

        Ok(Self::map_to_response_dto(updated))
    }

    // =====================================================
    // 3. Get Payment by ID
    // =====================================================
    pub async fn get_payment_by_id(&self, id: i32) -> AppResult<Option<PaymentResponseDto>> {
        let result = self.repos.payment.get_by_id(id).await?;
        Ok(result.map(Self::map_to_response_dto))
    }

    // =====================================================
    // 4. Get All Payments + FILTERS
    // =====================================================
    pub async fn get_all_payments(
        &self,
        filter: Option<PaymentFilterDto>,
    ) -> AppResult<Vec<PaymentResponseDto>> {
        // 1. Base payments
        let payments = self.repos.payment.get_all().await?;

        // 2. Lookup maps — loop mein get_by_id use karke (N+1, par simple)
        let mut customer_names: HashMap<i32, String> = HashMap::new();
        let mut employee_names: HashMap<i32, String> = HashMap::new();
        let mut invoice_numbers: HashMap<i32, String> = HashMap::new();

        for p in &payments {
            // Customer
            if let Some(cid) = p.customer_id {
                if !customer_names.contains_key(&cid) {
                    if let Ok(Some(c)) = self.repos.customer.get_by_id(cid).await {
                        customer_names.insert(cid, c.name);
                    }
                }
            }
            // Employee
            if !employee_names.contains_key(&p.employee_id) {
                if let Ok(Some(e)) = self.repos.employee.get_by_id(p.employee_id).await {
                    employee_names.insert(p.employee_id, e.name);
                }
            }
            // Invoice
            if !invoice_numbers.contains_key(&p.invoice_id) {
                if let Ok(Some(i)) = self.repos.invoice.get_by_id(p.invoice_id).await {
                    invoice_numbers.insert(p.invoice_id, i.invoice_number);
                }
            }
        }

        // 3. Enrich
        let mut enriched: Vec<PaymentResponseDto> = payments
            .into_iter()
            .map(|p| PaymentResponseDto {
                id: p.id,
                invoice_id: p.invoice_id,
                customer_id: p.customer_id,
                employee_id: p.employee_id,
                amount: p.amount,
                payment_method: p.payment_method,
                payment_date: p.payment_date,
                note: p.note,
                created_at: p.created_at,
                updated_at: p.updated_at,
                customer_name: p.customer_id.and_then(|id| customer_names.get(&id).cloned()),
                employee_name: employee_names.get(&p.employee_id).cloned(),
                invoice_number: invoice_numbers.get(&p.invoice_id).cloned(),
            })
            .collect();

        // 4. Filter
        if let Some(f) = filter {
            enriched.retain(|p| {
                if let Some(ref term) = f.search {
                    let q = term.trim().to_lowercase();
                    if !q.is_empty() {
                        let matches = p
                            .invoice_number
                            .as_ref()
                            .map_or(false, |v| v.to_lowercase().contains(&q))
                            || p
                                .customer_name
                                .as_ref()
                                .map_or(false, |v| v.to_lowercase().contains(&q))
                            || p
                                .employee_name
                                .as_ref()
                                .map_or(false, |v| v.to_lowercase().contains(&q))
                            || p
                                .note
                                .as_ref()
                                .map_or(false, |v| v.to_lowercase().contains(&q))
                            || p.payment_method.to_lowercase().contains(&q);
                        if !matches {
                            return false;
                        }
                    }
                }

                if let Some(inv_id) = f.invoice_id {
                    if p.invoice_id != inv_id {
                        return false;
                    }
                }

                if let Some(cust_id) = f.customer_id {
                    if p.customer_id != Some(cust_id) {
                        return false;
                    }
                }

                if let Some(ref cust_ids) = f.customer_ids {
                    if !cust_ids.is_empty() {
                        let matches = p.customer_id.map_or(false, |id| cust_ids.contains(&id));
                        if !matches {
                            return false;
                        }
                    }
                }

                if let Some(emp_id) = f.employee_id {
                    if p.employee_id != emp_id {
                        return false;
                    }
                }

                if let Some(ref emp_ids) = f.employee_ids {
                    if !emp_ids.is_empty() && !emp_ids.contains(&p.employee_id) {
                        return false;
                    }
                }

                if let Some(ref method) = f.payment_method {
                    if !method.trim().is_empty()
                        && p.payment_method.to_lowercase() != method.to_lowercase()
                    {
                        return false;
                    }
                }

                if let Some(ref methods) = f.payment_methods {
                    if !methods.is_empty() {
                        let m = p.payment_method.to_lowercase();
                        let matches = methods.iter().any(|x| x.to_lowercase() == m);
                        if !matches {
                            return false;
                        }
                    }
                }

                if let Some(min_amt) = f.min_amount {
                    if p.amount < min_amt {
                        return false;
                    }
                }

                if let Some(max_amt) = f.max_amount {
                    if p.amount > max_amt {
                        return false;
                    }
                }

                if let Some(ref from_str) = f.date_from {
                    if !from_str.trim().is_empty() {
                        if let Ok(parsed) = NaiveDate::parse_from_str(from_str, "%Y-%m-%d") {
                            if p.payment_date < parsed {
                                return false;
                            }
                        }
                    }
                }

                if let Some(ref to_str) = f.date_to {
                    if !to_str.trim().is_empty() {
                        if let Ok(parsed) = NaiveDate::parse_from_str(to_str, "%Y-%m-%d") {
                            if p.payment_date > parsed {
                                return false;
                            }
                        }
                    }
                }

                true
            });
        }

        Ok(enriched)
    }

    // =====================================================
    // 5. Get Payments by Invoice ID
    // =====================================================
    pub async fn get_payments_by_invoice_id(
        &self,
        invoice_id: i32,
    ) -> AppResult<Vec<PaymentResponseDto>> {
        let models = self.repos.payment.get_by_invoice_id(invoice_id).await?;
        Ok(models.into_iter().map(Self::map_to_response_dto).collect())
    }

    // =====================================================
    // 6. Get Payments by Customer ID
    // =====================================================
    pub async fn get_payments_by_customer_id(
        &self,
        customer_id: i32,
    ) -> AppResult<Vec<PaymentResponseDto>> {
        let models = self.repos.payment.get_by_customer_id(customer_id).await?;
        Ok(models.into_iter().map(Self::map_to_response_dto).collect())
    }

    // =====================================================
    // 7. Delete Payment
    // =====================================================
    pub async fn delete_payment(&self, id: i32) -> AppResult<u64> {
        let existing = self
            .repos
            .payment
            .get_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("Payment {} not found", id)))?;

        let res = self.repos.payment.delete(id).await?;

        self.recalculate_invoice_status(existing.invoice_id).await?;

        Ok(res.rows_affected)
    }

    // =====================================================
    // 8. Delete all payments of an invoice
    // =====================================================
    pub async fn delete_payments_by_invoice_id(&self, invoice_id: i32) -> AppResult<u64> {
        let res = self
            .repos
            .payment
            .delete_by_invoice_id(invoice_id)
            .await?;
        Ok(res.rows_affected)
    }

    // =====================================================
    // 9. Delete all payments of a customer
    // =====================================================
    pub async fn delete_payments_by_customer_id(&self, customer_id: i32) -> AppResult<u64> {
        let res = self
            .repos
            .payment
            .delete_by_customer_id(customer_id)
            .await?;
        Ok(res.rows_affected)
    }
}