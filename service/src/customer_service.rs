use db::dtos::customer::{
    CreateCustomerDto, CustomerFilterDto, CustomerResponseDto, UpdateCustomerDto,
};
use db::entities::customer::Model as CustomerModel;
use db::RepoContainer;
use crate::error::{AppError, AppResult};
use std::sync::Arc;

pub struct CustomerService {
    repos: Arc<RepoContainer>,
}

impl CustomerService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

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

        let customer = self.repos.customer.create(dto).await?;
        Ok(customer)
    }

    pub async fn fetch_all_customers(
        &self,
        filter: Option<CustomerFilterDto>,
    ) -> AppResult<Vec<CustomerResponseDto>> {
        let mut customers = self.repos.customer.get_all().await?;

        if let Some(f) = filter {
            customers.retain(|c| {
                if let Some(ref search) = f.search {
                    let s = search.to_lowercase();
                    let matches_name = c.name.to_lowercase().contains(&s);
                    let matches_phone = c.phone.as_ref().map_or(false, |p| p.to_lowercase().contains(&s));
                    let matches_whatsapp = c.whatsapp_number.as_ref().map_or(false, |w| w.to_lowercase().contains(&s));
                    let matches_email = c.email.as_ref().map_or(false, |e| e.to_lowercase().contains(&s));
                    let matches_area = c.area.as_ref().map_or(false, |a| a.to_lowercase().contains(&s));
                    let matches_city = c.city.as_ref().map_or(false, |ci| ci.to_lowercase().contains(&s));

                    if !(matches_name || matches_phone || matches_whatsapp || matches_email || matches_area || matches_city) {
                        return false;
                    }
                }

                if let Some(ref name) = f.name {
                    if !c.name.to_lowercase().contains(&name.to_lowercase()) {
                        return false;
                    }
                }

                if let Some(ref phone) = f.phone {
                    if !c.phone.as_ref().map_or(false, |p| p.contains(phone)) {
                        return false;
                    }
                }

                if let Some(ref whatsapp) = f.whatsapp_number {
                    if !c.whatsapp_number.as_ref().map_or(false, |w| w.contains(whatsapp)) {
                        return false;
                    }
                }

                if let Some(ref email) = f.email {
                    if !c.email.as_ref().map_or(false, |e| e.to_lowercase().contains(&email.to_lowercase())) {
                        return false;
                    }
                }

                if let Some(ref address) = f.address {
                    if !c.address.as_ref().map_or(false, |a| a.to_lowercase().contains(&address.to_lowercase())) {
                        return false;
                    }
                }

                if let Some(ref area) = f.area {
                    if !c.area.as_ref().map_or(false, |ar| ar.to_lowercase().contains(&area.to_lowercase())) {
                        return false;
                    }
                }

                if let Some(ref city) = f.city {
                    if !c.city.as_ref().map_or(false, |ci| ci.to_lowercase().contains(&city.to_lowercase())) {
                        return false;
                    }
                }

                if let Some(ref postal) = f.postal_code {
                    if !c.postal_code.as_ref().map_or(false, |p| p.contains(postal)) {
                        return false;
                    }
                }

                if let Some(emp_id) = f.employee_id {
                    if c.employee_id != Some(emp_id) {
                        return false;
                    }
                }

                if let Some(ref emp_ids) = f.employee_ids {
                    if let Some(emp_id) = c.employee_id {
                        if !emp_ids.contains(&emp_id) {
                            return false;
                        }
                    } else {
                        return false;
                    }
                }

                if let Some(active) = f.is_active {
                    if c.is_active != active {
                        return false;
                    }
                }

                true
            });
        }

        Ok(customers)
    }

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

        let updated_customer = self.repos.customer.update(dto).await?;
        Ok(updated_customer)
    }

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