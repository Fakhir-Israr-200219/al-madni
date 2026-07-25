use std::sync::Arc;
use db::RepoContainer;
use db::entities::role::Model as RoleModel;
use db::repositories::role_repo::{CreateRoleInput, UpdateRoleInput};
use crate::dtos::role::{CreateRoleDto, RoleFilterDto, UpdateRoleDto};
use crate::error::{AppError, AppResult};

pub struct RoleService {
    repos: Arc<RepoContainer>,
}

impl RoleService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    // 1. Create Role
    pub async fn create_role(&self, dto: CreateRoleDto) -> AppResult<RoleModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation("Role name cannot be empty!".to_owned()));
        }

        let input = CreateRoleInput {
            name: dto.name,
            description: dto.description,
            is_active: dto.is_active,
        };

        let role = self.repos.role.create(input).await?; // `?` automatically converts DbErr -> AppError::Database
        Ok(role)
    }

    // 2. Fetch All Roles
    pub async fn fetch_all_roles(&self, filter: Option<RoleFilterDto>) -> AppResult<Vec<RoleModel>> {
        let mut roles = self.repos.role.get_all().await?;

        if let Some(f) = filter {
            if let Some(search_term) = f.search {
                let term = search_term.to_lowercase();
                if !term.trim().is_empty() {
                    roles.retain(|r| {
                        r.name.to_lowercase().contains(&term)
                            || r.description
                                .as_ref()
                                .map(|d| d.to_lowercase().contains(&term))
                                .unwrap_or(false)
                    });
                }
            }

            if let Some(active) = f.is_active {
                roles.retain(|r| r.is_active == active);
            }
        }

        Ok(roles)
    }

    // 3. Fetch By ID
    pub async fn fetch_role_by_id(&self, id: i32) -> AppResult<RoleModel> {
        let role = self.repos.role.get_by_id(id).await?;

        match role {
            Some(r) => Ok(r),
            None => Err(AppError::NotFound(format!("Role with ID {} not found", id))),
        }
    }

    // 4. Update Role
    pub async fn update_role(&self, dto: UpdateRoleDto) -> AppResult<RoleModel> {
        if dto.name.trim().is_empty() {
            return Err(AppError::Validation("Role name cannot be empty!".to_owned()));
        }

        let input = UpdateRoleInput {
            id: dto.id,
            name: dto.name,
            description: dto.description,
            is_active: dto.is_active,
        };

        let updated_role = self.repos.role.update(input).await?;
        Ok(updated_role)
    }

    // 5. Delete Role
    pub async fn delete_role(&self, id: i32) -> AppResult<()> {
        let result = self.repos.role.delete(id).await?;

        if result.rows_affected == 0 {
            return Err(AppError::NotFound(format!("Role with ID {} not found to delete", id)));
        }

        Ok(())
    }
}