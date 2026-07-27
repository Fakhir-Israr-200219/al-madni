use crate::dtos::customer::{CreateCustomerDto, CustomerFilterDto, UpdateCustomerDto};
use crate::error::{AppError, AppResult};
use db::RepoContainer;
use db::entities::customer::Model as CustomerModel;
use db::repositories::customer_repo::{
    CreateCustomerInput, CustomerResponseDto, UpdateCustomerInput,
};
use std::sync::Arc;

pub struct CustomerService {
    repos: Arc<RepoContainer>,
}

impl CustomerService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Create Customer
    pub async fn create_customer(&self, dto: CreateCustomerDto) -> AppResult<CustomerModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation(
                "Customer name cannot be empty!".to_owned(),
            ));
        }

        if let Some(ref email) = dto.email {
            let trimmed = email.trim();
            if !trimmed.is_empty() && (!trimmed.contains('@') || !trimmed.contains('.')) {
                return Err(AppError::Validation(
                    "Invalid email address format!".to_owned(),
                ));
            }
        }

        let input = CreateCustomerInput {
            name: dto.name,
            phone: dto.phone,
            whatsapp_number: dto.whatsapp_number,
            email: dto.email,
            address: dto.address,
            area: dto.area,
            city: dto.city,
            postal_code: dto.postal_code,
            employee_id: dto.employee_id,
            is_active: dto.is_active,
        };

        let customer = self.repos.customer.create(input).await?;
        Ok(customer)
    }

    // 2. Fetch All Customers (With Employee Relation & Har Field Pe Filter)
    pub async fn fetch_all_customers(
        &self,
        filter: Option<CustomerFilterDto>,
    ) -> AppResult<Vec<CustomerResponseDto>> {
        let mut customers = self.repos.customer.get_all().await?;

        if let Some(f) = filter {
            // General Search (Name, Phone, WhatsApp, Email, Area, City)
            if let Some(search_term) = f.search {
                let term = search_term.to_lowercase();
                if !term.trim().is_empty() {
                    customers.retain(|c| {
                        c.name.to_lowercase().contains(&term)
                            || c.phone.as_ref().map(|p| p.contains(&term)).unwrap_or(false)
                            || c.whatsapp_number
                                .as_ref()
                                .map(|w| w.contains(&term))
                                .unwrap_or(false)
                            || c.email
                                .as_ref()
                                .map(|e| e.to_lowercase().contains(&term))
                                .unwrap_or(false)
                            || c.area
                                .as_ref()
                                .map(|a| a.to_lowercase().contains(&term))
                                .unwrap_or(false)
                            || c.city
                                .as_ref()
                                .map(|ct| ct.to_lowercase().contains(&term))
                                .unwrap_or(false)
                    });
                }
            }

            // Field-Specific Filtering
            if let Some(name) = f.name {
                let term = name.to_lowercase();
                customers.retain(|c| c.name.to_lowercase().contains(&term));
            }

            if let Some(phone) = f.phone {
                customers.retain(|c| {
                    c.phone
                        .as_ref()
                        .map(|p| p.contains(&phone))
                        .unwrap_or(false)
                });
            }

            if let Some(whatsapp) = f.whatsapp_number {
                customers.retain(|c| {
                    c.whatsapp_number
                        .as_ref()
                        .map(|w| w.contains(&whatsapp))
                        .unwrap_or(false)
                });
            }

            if let Some(email) = f.email {
                let term = email.to_lowercase();
                customers.retain(|c| {
                    c.email
                        .as_ref()
                        .map(|e| e.to_lowercase().contains(&term))
                        .unwrap_or(false)
                });
            }

            if let Some(address) = f.address {
                let term = address.to_lowercase();
                customers.retain(|c| {
                    c.address
                        .as_ref()
                        .map(|a| a.to_lowercase().contains(&term))
                        .unwrap_or(false)
                });
            }

            if let Some(area) = f.area {
                let term = area.to_lowercase();
                customers.retain(|c| {
                    c.area
                        .as_ref()
                        .map(|a| a.to_lowercase().contains(&term))
                        .unwrap_or(false)
                });
            }

            if let Some(city) = f.city {
                let term = city.to_lowercase();
                customers.retain(|c| {
                    c.city
                        .as_ref()
                        .map(|ct| ct.to_lowercase().contains(&term))
                        .unwrap_or(false)
                });
            }

            if let Some(postal_code) = f.postal_code {
                customers.retain(|c| {
                    c.postal_code
                        .as_ref()
                        .map(|pc| pc.contains(&postal_code))
                        .unwrap_or(false)
                });
            }

            // Single Employee ID Filter
            if let Some(employee_id) = f.employee_id {
                customers.retain(|c| c.employee_id == Some(employee_id));
            }

            // Multiple Employee IDs Filter
            if let Some(emp_ids) = f.employee_ids {
                if !emp_ids.is_empty() {
                    customers.retain(|c| {
                        c.employee_id
                            .map(|id| emp_ids.contains(&id))
                            .unwrap_or(false)
                    });
                }
            }

            if let Some(active) = f.is_active {
                customers.retain(|c| c.is_active == active);
            }
        }

        Ok(customers)
    }

    // 3. Fetch By ID (With Employee Relation)
    pub async fn fetch_customer_by_id(&self, id: i32) -> AppResult<CustomerResponseDto> {
        let customer = self.repos.customer.get_by_id(id).await?;

        match customer {
            Some(c) => Ok(c),
            None => Err(AppError::NotFound(format!(
                "Customer with ID {} not found",
                id
            ))),
        }
    }

    // 4. Update Customer
    pub async fn update_customer(&self, dto: UpdateCustomerDto) -> AppResult<CustomerModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation(
                "Customer name cannot be empty!".to_owned(),
            ));
        }

        if let Some(ref email) = dto.email {
            let trimmed = email.trim();
            if !trimmed.is_empty() && (!trimmed.contains('@') || !trimmed.contains('.')) {
                return Err(AppError::Validation(
                    "Invalid email address format!".to_owned(),
                ));
            }
        }

        let input = UpdateCustomerInput {
            id: dto.id,
            name: dto.name,
            phone: dto.phone,
            whatsapp_number: dto.whatsapp_number,
            email: dto.email,
            address: dto.address,
            area: dto.area,
            city: dto.city,
            postal_code: dto.postal_code,
            employee_id: dto.employee_id,
            is_active: dto.is_active,
        };

        let updated_customer = self.repos.customer.update(input).await?;
        Ok(updated_customer)
    }

    // 5. Delete Customer
    pub async fn delete_customer(&self, id: i32) -> AppResult<()> {
        let result = self.repos.customer.delete(id).await?;

        if result.rows_affected == 0 {
            return Err(AppError::NotFound(format!(
                "Customer with ID {} not found to delete",
                id
            )));
        }

        Ok(())
    }
}
