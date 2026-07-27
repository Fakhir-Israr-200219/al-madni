use tauri::State;
use db::dtos::customer::{
    CreateCustomerDto, CustomerFilterDto, CustomerResponseDto, UpdateCustomerDto,
};
use db::entities::customer::Model as CustomerModel;
use service::AppResult;
use crate::AppState;

#[tauri::command]
pub async fn create_customer_command(
    state: State<'_, AppState>,
    payload: CreateCustomerDto,
) -> AppResult<CustomerModel> {
    state.customer_service.create_customer(payload).await
}

#[tauri::command]
pub async fn get_all_customers_command(
    state: State<'_, AppState>,
    filter: Option<CustomerFilterDto>,
) -> AppResult<Vec<CustomerResponseDto>> {
    state.customer_service.fetch_all_customers(filter).await
}

#[tauri::command]
pub async fn get_customer_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<CustomerResponseDto> {
    state.customer_service.fetch_customer_by_id(id).await
}

#[tauri::command]
pub async fn update_customer_command(
    state: State<'_, AppState>,
    payload: UpdateCustomerDto,
) -> AppResult<CustomerModel> {
    state.customer_service.update_customer(payload).await
}

#[tauri::command]
pub async fn delete_customer_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.customer_service.delete_customer(id).await
}