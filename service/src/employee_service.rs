use db::dtos::employee::{
    CreateEmployeeDto, EmployeeFilterDto, EmployeeResponseDto, UpdateEmployeeDto,
};
use db::entities::employee::Model as EmployeeModel;
use db::RepoContainer;
use crate::error::{AppError, AppResult};
use std::sync::Arc;

pub struct EmployeeService {
    repos: Arc<RepoContainer>,
}

impl EmployeeService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Create Employee
    pub async fn create_employee(&self, dto: CreateEmployeeDto) -> AppResult<EmployeeModel> {
        // ✅ Validation Checks
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation(
                "Employee name cannot be empty!".to_owned(),
            ));
        }

        // ✅ Company ID Validation
        if dto.company_id <= 0 {
            return Err(AppError::Validation(
                "Invalid company ID!".to_owned(),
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

        if let Some(ref pin) = dto.pin_code {
            let trimmed = pin.trim();
            if !trimmed.is_empty()
                && (trimmed.len() != 4 || !trimmed.chars().all(|c| c.is_ascii_digit()))
            {
                return Err(AppError::Validation(
                    "PIN code must be exactly 4 numeric digits!".to_owned(),
                ));
            }
        }

        let employee = self.repos.employee.create(dto).await?;
        Ok(employee)
    }

    // 2. Fetch All Employees (With Relations & Optional Filtering)
    pub async fn fetch_all_employees(
        &self,
        filter: Option<EmployeeFilterDto>,
    ) -> AppResult<Vec<EmployeeResponseDto>> {
        let mut employees = self.repos.employee.get_all().await?;

        if let Some(f) = filter {
            // General Search (Name, Email, Phone, Company Name, Role Name)
            if let Some(search_term) = f.search {
                let term = search_term.to_lowercase();
                if !term.trim().is_empty() {
                    employees.retain(|e| {
                        e.name.to_lowercase().contains(&term)
                            || e.email
                                .as_ref()
                                .map(|em| em.to_lowercase().contains(&term))
                                .unwrap_or(false)
                            || e.phone
                                .as_ref()
                                .map(|ph| ph.contains(&term))
                                .unwrap_or(false)
                            || e.company_name
                                .as_ref()
                                .map(|c| c.to_lowercase().contains(&term))
                                .unwrap_or(false) // ✅ Company Name search
                            || e.role_name
                                .as_ref()
                                .map(|r| r.to_lowercase().contains(&term))
                                .unwrap_or(false) // ✅ Role Name search
                    });
                }
            }

            // ✅ Single Company ID Filter
            if let Some(company_id) = f.company_id {
                employees.retain(|e| e.company_id == company_id);
            }

            // ✅ Multiple Company IDs Filter
            if let Some(company_ids) = f.company_ids {
                if !company_ids.is_empty() {
                    employees.retain(|e| company_ids.contains(&e.company_id));
                }
            }

            // Single Role ID Filter
            if let Some(role_id) = f.role_id {
                employees.retain(|e| e.role_id == Some(role_id));
            }

            // Multiple Role IDs Filter
            if let Some(role_ids) = f.role_ids {
                if !role_ids.is_empty() {
                    employees
                        .retain(|e| e.role_id.map(|id| role_ids.contains(&id)).unwrap_or(false));
                }
            }

            // Status Filter
            if let Some(active) = f.is_active {
                employees.retain(|e| e.is_active == active);
            }
        }

        Ok(employees)
    }

    // 3. Fetch By ID (With Joined Role & Company)
    pub async fn fetch_employee_by_id(&self, id: i32) -> AppResult<EmployeeResponseDto> {
        let employee = self.repos.employee.get_by_id(id).await?;

        match employee {
            Some(e) => Ok(e),
            None => Err(AppError::NotFound(format!(
                "Employee with ID {} not found",
                id
            ))),
        }
    }

    // 4. Update Employee
    pub async fn update_employee(&self, dto: UpdateEmployeeDto) -> AppResult<EmployeeModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation(
                "Employee name cannot be empty!".to_owned(),
            ));
        }

        // ✅ Company ID Validation
        if dto.company_id <= 0 {
            return Err(AppError::Validation(
                "Invalid company ID!".to_owned(),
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

        if let Some(ref pin) = dto.pin_code {
            let trimmed = pin.trim();
            if !trimmed.is_empty()
                && (trimmed.len() != 4 || !trimmed.chars().all(|c| c.is_ascii_digit()))
            {
                return Err(AppError::Validation(
                    "PIN code must be exactly 4 numeric digits!".to_owned(),
                ));
            }
        }

        let updated_employee = self.repos.employee.update(dto).await?;
        Ok(updated_employee)
    }

    // 5. Delete Employee
    pub async fn delete_employee(&self, id: i32) -> AppResult<()> {
        let result = self.repos.employee.delete(id).await?;

        if result.rows_affected == 0 {
            return Err(AppError::NotFound(format!(
                "Employee with ID {} not found to delete",
                id
            )));
        }

        Ok(())
    }
}