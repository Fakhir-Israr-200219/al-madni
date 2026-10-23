use tauri::State;
use db::dtos::payment::{
    CreatePaymentDto, PaymentFilterDto, PaymentResponseDto, UpdatePaymentDto,
};
use service::AppResult;
use crate::AppState;

#[tauri::command]
pub async fn record_payment_command(
    state: State<'_, AppState>,
    payload: CreatePaymentDto,
) -> AppResult<PaymentResponseDto> {
    state.payment_service.record_payment(payload).await
}

#[tauri::command]
pub async fn update_payment_command(
    state: State<'_, AppState>,
    payload: UpdatePaymentDto,
) -> AppResult<PaymentResponseDto> {
    state.payment_service.update_payment(payload).await
}

#[tauri::command]
pub async fn get_payment_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<Option<PaymentResponseDto>> {
    state.payment_service.get_payment_by_id(id).await
}

#[tauri::command]
pub async fn get_all_payments_command(
    state: State<'_, AppState>,
    filter: Option<PaymentFilterDto>,
) -> AppResult<Vec<PaymentResponseDto>> {
    state.payment_service.get_all_payments(filter).await
}

#[tauri::command]
pub async fn get_payments_by_invoice_id_command(
    state: State<'_, AppState>,
    invoice_id: i32,
) -> AppResult<Vec<PaymentResponseDto>> {
    state.payment_service.get_payments_by_invoice_id(invoice_id).await
}

#[tauri::command]
pub async fn get_payments_by_customer_id_command(
    state: State<'_, AppState>,
    customer_id: i32,
) -> AppResult<Vec<PaymentResponseDto>> {
    state.payment_service.get_payments_by_customer_id(customer_id).await
}

#[tauri::command]
pub async fn delete_payment_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<u64> {
    state.payment_service.delete_payment(id).await
}

#[tauri::command]
pub async fn delete_payments_by_invoice_id_command(
    state: State<'_, AppState>,
    invoice_id: i32,
) -> AppResult<u64> {
    state.payment_service.delete_payments_by_invoice_id(invoice_id).await
}

#[tauri::command]
pub async fn delete_payments_by_customer_id_command(
    state: State<'_, AppState>,
    customer_id: i32,
) -> AppResult<u64> {
    state.payment_service.delete_payments_by_customer_id(customer_id).await
}