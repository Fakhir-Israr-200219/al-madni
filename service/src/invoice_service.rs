use crate::dtos::invoice::{
    CreateInvoiceDto, InvoiceFilterDto, InvoiceWithItemsResponseDto, UpdateInvoiceDto,
};
use crate::error::{AppError, AppResult};
use db::RepoContainer;
use db::entities::invoice::Model as InvoiceModel;
use db::repositories::invoice_item_repo::CreateInvoiceItemInput;
use db::repositories::invoice_repo::{CreateInvoiceInput, InvoiceResponseDto, UpdateInvoiceInput};
use std::sync::Arc;

pub struct InvoiceService {
    repos: Arc<RepoContainer>,
}

impl InvoiceService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // --- PRIVATE VALIDATION HELPERS ---

    fn validate_create_dto(&self, dto: &CreateInvoiceDto) -> AppResult<()> {
        if dto.invoice_number.trim().is_empty() {
            return Err(AppError::Validation(
                "Invoice number cannot be empty!".to_owned(),
            ));
        }

        if dto.employee_id <= 0 {
            return Err(AppError::Validation("Invalid employee ID!".to_owned()));
        }

        if let Some(cust_id) = dto.customer_id {
            if cust_id <= 0 {
                return Err(AppError::Validation("Invalid customer ID!".to_owned()));
            }
        }

        if dto.payment_method.trim().is_empty() {
            return Err(AppError::Validation(
                "Payment method cannot be empty!".to_owned(),
            ));
        }

        if dto.status.trim().is_empty() {
            return Err(AppError::Validation(
                "Invoice status cannot be empty!".to_owned(),
            ));
        }

        if let Some(ref items) = dto.items {
            for item in items {
                if item.product_id <= 0 {
                    return Err(AppError::Validation(
                        "Invalid product ID in invoice item!".to_owned(),
                    ));
                }
                if item.quantity <= 0 {
                    return Err(AppError::Validation(
                        "Quantity must be greater than zero!".to_owned(),
                    ));
                }
            }
        }

        Ok(())
    }

    fn validate_update_dto(&self, dto: &UpdateInvoiceDto) -> AppResult<()> {
        if dto.id <= 0 {
            return Err(AppError::Validation("Invalid invoice ID!".to_owned()));
        }

        if dto.invoice_number.trim().is_empty() {
            return Err(AppError::Validation(
                "Invoice number cannot be empty!".to_owned(),
            ));
        }

        if dto.employee_id <= 0 {
            return Err(AppError::Validation("Invalid employee ID!".to_owned()));
        }

        if let Some(cust_id) = dto.customer_id {
            if cust_id <= 0 {
                return Err(AppError::Validation("Invalid customer ID!".to_owned()));
            }
        }

        if dto.payment_method.trim().is_empty() {
            return Err(AppError::Validation(
                "Payment method cannot be empty!".to_owned(),
            ));
        }

        if dto.status.trim().is_empty() {
            return Err(AppError::Validation(
                "Invoice status cannot be empty!".to_owned(),
            ));
        }

        Ok(())
    }

    // --- SERVICE METHODS ---

    // 1. Create Invoice (Support Single Invoice or Invoice With Line Items)
    pub async fn create_invoice(&self, dto: CreateInvoiceDto) -> AppResult<InvoiceModel> {
        self.validate_create_dto(&dto)?;

        // Duplicate invoice number check
        if let Some(_) = self
            .repos
            .invoice
            .get_by_invoice_number(&dto.invoice_number)
            .await?
        {
            return Err(AppError::Validation(format!(
                "Invoice with number '{}' already exists!",
                dto.invoice_number
            )));
        }

        let input = CreateInvoiceInput {
            invoice_number: dto.invoice_number,
            customer_id: dto.customer_id,
            employee_id: dto.employee_id,
            total_amount: dto.total_amount,
            discount_amount: dto.discount_amount,
            tax_amount: dto.tax_amount,
            grand_total: dto.grand_total,
            paid_amount: dto.paid_amount,
            due_amount: dto.due_amount,
            payment_method: dto.payment_method,
            status: dto.status,
        };

        // Create main invoice record
        let invoice = self.repos.invoice.create(input).await?;

        // Agar payload me line items pass kiye gaye hain to bulk insert kar do
        if let Some(items) = dto.items {
            if !items.is_empty() {
                let item_inputs: Vec<CreateInvoiceItemInput> = items
                    .into_iter()
                    .map(|item| CreateInvoiceItemInput {
                        invoice_id: invoice.id,
                        product_id: item.product_id,
                        quantity: item.quantity,
                        unit_price: item.unit_price,
                        discount_percentage: item.discount_percentage,
                        manual_discount: item.manual_discount,
                        total_discount: item.total_discount,
                        subtotal: item.subtotal,
                    })
                    .collect();

                self.repos.invoice_item.create_many(item_inputs).await?;
            }
        }

        Ok(invoice)
    }

    // 2. Fetch Invoice By ID Along With Its Line Items
    pub async fn fetch_invoice_with_line_items(
        &self,
        invoice_id: i32,
    ) -> AppResult<InvoiceWithItemsResponseDto> {
        if invoice_id <= 0 {
            return Err(AppError::Validation("Invalid invoice ID!".to_owned()));
        }

        // Fetch invoice headers with Customer & Employee names
        let invoice = self
            .repos
            .invoice
            .get_by_id(invoice_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("Invoice with ID {} not found", invoice_id))
            })?;

        // Call `get_by_invoice_id` from InvoiceItemRepository
        let items = self
            .repos
            .invoice_item
            .get_by_invoice_id(invoice_id)
            .await?;

        Ok(InvoiceWithItemsResponseDto { invoice, items })
    }

    // 3. Fetch All Invoices
    pub async fn fetch_all_invoices(
        &self,
        filter: Option<InvoiceFilterDto>,
    ) -> AppResult<Vec<InvoiceResponseDto>> {
        let mut invoices = self.repos.invoice.get_all().await?;

        if let Some(f) = filter {
            // General Search (Invoice Number, Payment Method, Status, Customer Name, Employee Name)
            if let Some(search_term) = f.search {
                let term = search_term.to_lowercase();
                if !term.trim().is_empty() {
                    invoices.retain(|i| {
                        i.invoice_number.to_lowercase().contains(&term)
                            || i.payment_method.to_lowercase().contains(&term)
                            || i.status.to_lowercase().contains(&term)
                            || i.customer_name
                                .as_ref()
                                .map(|cn| cn.to_lowercase().contains(&term))
                                .unwrap_or(false)
                            || i.employee_name
                                .as_ref()
                                .map(|en| en.to_lowercase().contains(&term))
                                .unwrap_or(false)
                    });
                }
            }

            if let Some(inv_no) = f.invoice_number {
                let term = inv_no.to_lowercase();
                invoices.retain(|i| i.invoice_number.to_lowercase().contains(&term));
            }

            // Single Customer ID Filter
            if let Some(cust_id) = f.customer_id {
                invoices.retain(|i| i.customer_id == Some(cust_id));
            }

            // Multiple Customer IDs Filter
            if let Some(cust_ids) = f.customer_ids {
                if !cust_ids.is_empty() {
                    invoices.retain(|i| {
                        i.customer_id
                            .map(|id| cust_ids.contains(&id))
                            .unwrap_or(false)
                    });
                }
            }

            // Single Employee ID Filter
            if let Some(emp_id) = f.employee_id {
                invoices.retain(|i| i.employee_id == emp_id);
            }

            // Multiple Employee IDs Filter
            if let Some(emp_ids) = f.employee_ids {
                if !emp_ids.is_empty() {
                    invoices.retain(|i| emp_ids.contains(&i.employee_id));
                }
            }

            if let Some(pm) = f.payment_method {
                let term = pm.to_lowercase();
                invoices.retain(|i| i.payment_method.to_lowercase().contains(&term));
            }

            if let Some(st) = f.status {
                let term = st.to_lowercase();
                invoices.retain(|i| i.status.to_lowercase().contains(&term));
            }

            if let Some(min_gt) = f.min_grand_total {
                invoices.retain(|i| i.grand_total >= min_gt);
            }

            if let Some(max_gt) = f.max_grand_total {
                invoices.retain(|i| i.grand_total <= max_gt);
            }
        }

        Ok(invoices)
    }

    // 4. Fetch By ID (Without Line Items)
    pub async fn fetch_invoice_by_id(&self, id: i32) -> AppResult<InvoiceResponseDto> {
        if id <= 0 {
            return Err(AppError::Validation("Invalid invoice ID!".to_owned()));
        }

        let invoice = self.repos.invoice.get_by_id(id).await?;

        match invoice {
            Some(i) => Ok(i),
            None => Err(AppError::NotFound(format!(
                "Invoice with ID {} not found",
                id
            ))),
        }
    }

    // 5. Fetch By Invoice Number
    pub async fn fetch_by_invoice_number(
        &self,
        invoice_number: &str,
    ) -> AppResult<InvoiceResponseDto> {
        let trimmed = invoice_number.trim();
        if trimmed.is_empty() {
            return Err(AppError::Validation(
                "Invoice number cannot be empty!".to_owned(),
            ));
        }

        let invoice = self.repos.invoice.get_by_invoice_number(trimmed).await?;

        match invoice {
            Some(i) => Ok(i),
            None => Err(AppError::NotFound(format!(
                "Invoice with number '{}' not found",
                trimmed
            ))),
        }
    }

    // 6. Update Invoice
    pub async fn update_invoice(&self, dto: UpdateInvoiceDto) -> AppResult<InvoiceModel> {
        self.validate_update_dto(&dto)?;

        let _ = self.fetch_invoice_by_id(dto.id).await?;

        let input = UpdateInvoiceInput {
            id: dto.id,
            invoice_number: dto.invoice_number,
            customer_id: dto.customer_id,
            employee_id: dto.employee_id,
            total_amount: dto.total_amount,
            discount_amount: dto.discount_amount,
            tax_amount: dto.tax_amount,
            grand_total: dto.grand_total,
            paid_amount: dto.paid_amount,
            due_amount: dto.due_amount,
            payment_method: dto.payment_method,
            status: dto.status,
        };

        let updated_invoice = self.repos.invoice.update(input).await?;
        Ok(updated_invoice)
    }

    // 7. Delete Invoice
    pub async fn delete_invoice(&self, id: i32) -> AppResult<()> {
        if id <= 0 {
            return Err(AppError::Validation("Invalid invoice ID!".to_owned()));
        }

        let result = self.repos.invoice.delete(id).await?;

        if result.rows_affected == 0 {
            return Err(AppError::NotFound(format!(
                "Invoice with ID {} not found to delete",
                id
            )));
        }

        Ok(())
    }
}
