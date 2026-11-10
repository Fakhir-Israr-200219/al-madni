use crate::error::{AppError, AppResult};
use chrono::NaiveDate;
use db::RepoContainer;
use db::dtos::invoice::{
    CreateInvoiceDto, InvoiceFilterDto, InvoiceResponseDto, InvoiceWithItemsResponseDto,
    UpdateInvoiceDto,
};
use db::entities::invoice::Model as InvoiceModel;
use db::repositories::invoice_item_repo::CreateInvoiceItemInput;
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

        // ✅ Company ID Validation
        if dto.company_id <= 0 {
            return Err(AppError::Validation("Invalid company ID!".to_owned()));
        }

        if dto.employee_id <= 0 {
            return Err(AppError::Validation("Invalid employee ID!".to_owned()));
        }

        if let Some(cust_id) = dto.customer_id {
            if cust_id <= 0 {
                return Err(AppError::Validation("Invalid customer ID!".to_owned()));
            }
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

        // ✅ Company ID Validation
        if dto.company_id <= 0 {
            return Err(AppError::Validation("Invalid company ID!".to_owned()));
        }

        if dto.employee_id <= 0 {
            return Err(AppError::Validation("Invalid employee ID!".to_owned()));
        }

        if let Some(cust_id) = dto.customer_id {
            if cust_id <= 0 {
                return Err(AppError::Validation("Invalid customer ID!".to_owned()));
            }
        }

        if dto.status.trim().is_empty() {
            return Err(AppError::Validation(
                "Invoice status cannot be empty!".to_owned(),
            ));
        }

        Ok(())
    }

    // --- SERVICE METHODS ---

    // 1. Create Invoice (Transactional)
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

        let items_option = dto.items.clone();

        // ✅ Parse created_at if provided, otherwise use current time
        let created_at = if let Some(ref date_str) = dto.created_at {
            if let Ok(date) = chrono::NaiveDate::parse_from_str(date_str, "%Y-%m-%d") {
                date.and_hms_opt(0, 0, 0)
                    .unwrap_or(chrono::Utc::now().naive_utc())
            } else {
                chrono::Utc::now().naive_utc()
            }
        } else {
            chrono::Utc::now().naive_utc()
        };

        let input = CreateInvoiceDto {
            invoice_number: dto.invoice_number,
            company_id: dto.company_id, // ✅ Add kiya
            customer_id: dto.customer_id,
            employee_id: dto.employee_id,
            total_amount: dto.total_amount,
            discount_amount: dto.discount_amount,
            tax_amount: dto.tax_amount,
            grand_total: dto.grand_total,
            due_amount: dto.due_amount,
            status: dto.status,
            items: dto.items,
            created_at: Some(created_at.to_string()),
        };

        let db = self.repos.invoice.get_db();
        let invoice = self.repos.invoice.create(db, input).await?;

        if let Some(items) = items_option {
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

    // 2. Fetch Invoice By ID Along With Line Items
    pub async fn fetch_invoice_with_line_items(
        &self,
        invoice_id: i32,
    ) -> AppResult<InvoiceWithItemsResponseDto> {
        if invoice_id <= 0 {
            return Err(AppError::Validation("Invalid invoice ID!".to_owned()));
        }

        let invoice = self
            .repos
            .invoice
            .get_by_id(invoice_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("Invoice with ID {} not found", invoice_id))
            })?;

        let items = self
            .repos
            .invoice_item
            .get_by_invoice_id(invoice_id)
            .await?;

        Ok(InvoiceWithItemsResponseDto { invoice, items })
    }

    // 3. Fetch All Invoices + Service Layer Filtering
    pub async fn fetch_all_invoices(
        &self,
        filter: Option<InvoiceFilterDto>,
    ) -> AppResult<Vec<InvoiceResponseDto>> {
        let mut invoices = self.repos.invoice.get_all().await?;

        if let Some(f) = filter {
            invoices.retain(|inv| {
                // Search in multiple fields (including company name)
                if let Some(ref search) = f.search {
                    let term = search.to_lowercase();
                    let match_inv = inv.invoice_number.to_lowercase().contains(&term);
                    let match_st = inv.status.to_lowercase().contains(&term);
                    let match_cust = inv
                        .customer_name
                        .as_ref()
                        .map_or(false, |c| c.to_lowercase().contains(&term));
                    let match_emp = inv
                        .employee_name
                        .as_ref()
                        .map_or(false, |e| e.to_lowercase().contains(&term));
                    let match_comp = inv
                        .company_name
                        .as_ref()
                        .map_or(false, |c| c.to_lowercase().contains(&term)); // ✅ Add kiya

                    if !(match_inv || match_st || match_cust || match_emp || match_comp) {
                        return false;
                    }
                }

                if let Some(ref inv_no) = f.invoice_number {
                    if !inv_no.trim().is_empty()
                        && !inv
                            .invoice_number
                            .to_lowercase()
                            .contains(&inv_no.to_lowercase())
                    {
                        return false;
                    }
                }

                // ✅ Company ID Filter
                if let Some(company_id) = f.company_id {
                    if inv.company_id != company_id {
                        return false;
                    }
                }

                // ✅ Company IDs Filter
                if let Some(ref company_ids) = f.company_ids {
                    if !company_ids.is_empty() && !company_ids.contains(&inv.company_id) {
                        return false;
                    }
                }

                if let Some(cust_id) = f.customer_id {
                    if inv.customer_id != Some(cust_id) {
                        return false;
                    }
                }

                if let Some(ref cust_ids) = f.customer_ids {
                    if !cust_ids.is_empty() {
                        let matches = inv.customer_id.map_or(false, |id| cust_ids.contains(&id));
                        if !matches {
                            return false;
                        }
                    }
                }

                if let Some(emp_id) = f.employee_id {
                    if inv.employee_id != emp_id {
                        return false;
                    }
                }

                if let Some(ref emp_ids) = f.employee_ids {
                    if !emp_ids.is_empty() && !emp_ids.contains(&inv.employee_id) {
                        return false;
                    }
                }

                if let Some(ref st) = f.status {
                    if !st.trim().is_empty()
                        && !inv.status.to_lowercase().contains(&st.to_lowercase())
                    {
                        return false;
                    }
                }

                if let Some(min_gt) = f.min_grand_total {
                    if inv.grand_total < min_gt {
                        return false;
                    }
                }

                if let Some(max_gt) = f.max_grand_total {
                    if inv.grand_total > max_gt {
                        return false;
                    }
                }

                if let Some(ref date_from) = f.date_from {
                    if !date_from.trim().is_empty() {
                        if let Ok(parsed_date) = NaiveDate::parse_from_str(date_from, "%Y-%m-%d") {
                            let inv_date = inv.created_at.date();
                            if inv_date < parsed_date {
                                return false;
                            }
                        }
                    }
                }

                if let Some(ref date_to) = f.date_to {
                    if !date_to.trim().is_empty() {
                        if let Ok(parsed_date) = NaiveDate::parse_from_str(date_to, "%Y-%m-%d") {
                            let inv_date = inv.created_at.date();
                            if inv_date > parsed_date {
                                return false;
                            }
                        }
                    }
                }
                true
            });
        }

        Ok(invoices)
    }

    // 4. Fetch By ID
    pub async fn fetch_invoice_by_id(&self, id: i32) -> AppResult<InvoiceResponseDto> {
        if id <= 0 {
            return Err(AppError::Validation("Invalid invoice ID!".to_owned()));
        }

        self.repos
            .invoice
            .get_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("Invoice with ID {} not found", id)))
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

        self.repos
            .invoice
            .get_by_invoice_number(trimmed)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("Invoice with number '{}' not found", trimmed))
            })
    }

    // 6. Update Invoice
    pub async fn update_invoice(
        &self,
        dto: UpdateInvoiceDto,
    ) -> AppResult<InvoiceWithItemsResponseDto> {
        self.validate_update_dto(&dto)?;
        let _ = self.fetch_invoice_by_id(dto.id).await?;

        if let Some(ref items) = dto.items {
            for item in items {
                if item.product_id <= 0 {
                    return Err(AppError::Validation("Invalid product ID!".to_owned()));
                }
                if item.quantity <= 0 {
                    return Err(AppError::Validation("Quantity must be > 0!".to_owned()));
                }
            }
        }

        let items_option = dto.items.clone();
        let invoice_id = dto.id;

        let _updated_invoice = self.repos.invoice.update(dto).await?;

        if let Some(items) = items_option {
            self.repos
                .invoice_item
                .delete_by_invoice_id(invoice_id)
                .await?;

            if !items.is_empty() {
                let item_inputs: Vec<CreateInvoiceItemInput> = items
                    .into_iter()
                    .map(|item| CreateInvoiceItemInput {
                        invoice_id,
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

        self.fetch_invoice_with_line_items(invoice_id).await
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

    pub fn get_db(&self) -> &sea_orm::DatabaseConnection {
        self.repos.invoice.get_db()
    }
}