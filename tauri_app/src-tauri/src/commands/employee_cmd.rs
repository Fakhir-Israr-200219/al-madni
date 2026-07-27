use tauri::State;
use db::dtos::employee::{
    CreateEmployeeDto, EmployeeFilterDto, EmployeeResponseDto, UpdateEmployeeDto,
};
use db::entities::employee::Model as EmployeeModel;
use service::AppResult;
use crate::AppState;

#[tauri::command]
pub async fn create_employee_command(
    state: State<'_, AppState>,
    payload: CreateEmployeeDto,
) -> AppResult<EmployeeModel> {
    state.employee_service.create_employee(payload).await
}

#[tauri::command]
pub async fn get_all_employees_command(
    state: State<'_, AppState>,
    filter: Option<EmployeeFilterDto>,
) -> AppResult<Vec<EmployeeResponseDto>> {
    state.employee_service.fetch_all_employees(filter).await
}

#[tauri::command]
pub async fn get_employee_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<EmployeeResponseDto> {
    state.employee_service.fetch_employee_by_id(id).await
}

#[tauri::command]
pub async fn update_employee_command(
    state: State<'_, AppState>,
    payload: UpdateEmployeeDto,
) -> AppResult<EmployeeModel> {
    state.employee_service.update_employee(payload).await
}

#[tauri::command]
pub async fn delete_employee_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.employee_service.delete_employee(id).await
}