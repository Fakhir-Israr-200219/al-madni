use crate::AppState;
use db::dtos::credit::{
    CreateCreditDto, CreditResponseDto, CreditWithDetailsDto, UpdateCreditDto,
};
use service::AppResult;
use tauri::State;

#[tauri::command]
pub async fn create_credit_command(
    state: State<'_, AppState>,
    payload: CreateCreditDto,
) -> AppResult<CreditResponseDto> {
    state.credit_service.create_credit(payload).await
}

#[tauri::command]
pub async fn get_all_credits_with_details_command(
    state: State<'_, AppState>,
) -> AppResult<Vec<CreditWithDetailsDto>> {
    state.credit_service.get_all_credits_with_details().await
}

#[tauri::command]
pub async fn get_credit_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<Option<CreditResponseDto>> {
    state.credit_service.get_credit_by_id(id).await
}

#[tauri::command]
pub async fn get_credit_by_id_with_details_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<Option<CreditWithDetailsDto>> {
    state.credit_service.get_credit_by_id_with_details(id).await
}

#[tauri::command]
pub async fn get_credits_by_customer_id_command(
    state: State<'_, AppState>,
    customer_id: i32,
) -> AppResult<Vec<CreditResponseDto>> {
    state.credit_service.get_credits_by_customer_id(customer_id).await
}

#[tauri::command]
pub async fn get_credit_by_invoice_id_command(
    state: State<'_, AppState>,
    invoice_id: i32,
) -> AppResult<Option<CreditResponseDto>> {
    state.credit_service.get_credit_by_invoice_id(invoice_id).await
}

#[tauri::command]
pub async fn update_credit_command(
    state: State<'_, AppState>,
    payload: UpdateCreditDto,
) -> AppResult<CreditResponseDto> {
    state.credit_service.update_credit(payload).await
}

#[tauri::command]
pub async fn delete_credit_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<u64> {
    state.credit_service.delete_credit(id).await
}

#[tauri::command]
pub async fn delete_credits_by_invoice_id_command(
    state: State<'_, AppState>,
    invoice_id: i32,
) -> AppResult<u64> {
    state.credit_service.delete_credits_by_invoice_id(invoice_id).await
}

#[tauri::command]
pub async fn delete_credits_by_customer_id_command(
    state: State<'_, AppState>,
    customer_id: i32,
) -> AppResult<u64> {
    state.credit_service.delete_credits_by_customer_id(customer_id).await
}