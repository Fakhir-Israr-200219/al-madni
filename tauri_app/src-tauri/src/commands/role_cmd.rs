use tauri::State;
use db::dtos::role::{CreateRoleDto, RoleFilterDto, UpdateRoleDto};
use db::entities::role::Model as RoleModel;
use service::AppResult;
use crate::AppState;

#[tauri::command]
pub async fn create_role_command(
    state: State<'_, AppState>,
    payload: CreateRoleDto,
) -> AppResult<RoleModel> {
    state.role_service.create_role(payload).await
}

#[tauri::command]
pub async fn get_all_roles_command(
    state: State<'_, AppState>,
    filter: Option<RoleFilterDto>,
) -> AppResult<Vec<RoleModel>> {
    state.role_service.fetch_all_roles(filter).await
}

#[tauri::command]
pub async fn get_role_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<RoleModel> {
    state.role_service.fetch_role_by_id(id).await
}

#[tauri::command]
pub async fn update_role_command(
    state: State<'_, AppState>,
    payload: UpdateRoleDto,
) -> AppResult<RoleModel> {
    state.role_service.update_role(payload).await
}

#[tauri::command]
pub async fn delete_role_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.role_service.delete_role(id).await
}