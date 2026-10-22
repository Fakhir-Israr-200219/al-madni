use tauri::State;
use db::dtos::invoice::{
    CreateInvoiceDto, InvoiceFilterDto, InvoiceResponseDto, InvoiceWithItemsResponseDto,
    UpdateInvoiceDto,
};
use db::entities::invoice::Model as InvoiceModel;
use service::AppResult;
use crate::AppState;

#[tauri::command]
pub async fn create_invoice_command(
    state: State<'_, AppState>,
    payload: CreateInvoiceDto,
) -> AppResult<InvoiceModel> {
    state.invoice_service.create_invoice(payload).await
}

#[tauri::command]
pub async fn get_invoice_with_line_items_command(
    state: State<'_, AppState>,
    invoice_id: i32,
) -> AppResult<InvoiceWithItemsResponseDto> {
    state
        .invoice_service
        .fetch_invoice_with_line_items(invoice_id)
        .await
}

#[tauri::command]
pub async fn get_all_invoices_command(
    state: State<'_, AppState>,
    filter: Option<InvoiceFilterDto>,
) -> AppResult<Vec<InvoiceResponseDto>> {
    state.invoice_service.fetch_all_invoices(filter).await
}

#[tauri::command]
pub async fn get_invoice_by_id_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<InvoiceResponseDto> {
    state.invoice_service.fetch_invoice_by_id(id).await
}

#[tauri::command]
pub async fn get_invoice_by_number_command(
    state: State<'_, AppState>,
    invoice_number: String,
) -> AppResult<InvoiceResponseDto> {
    state
        .invoice_service
        .fetch_by_invoice_number(&invoice_number)
        .await
}

#[tauri::command]
pub async fn update_invoice_command(
    state: State<'_, AppState>,
    payload: UpdateInvoiceDto,
) -> AppResult<InvoiceWithItemsResponseDto> {
    state.invoice_service.update_invoice(payload).await
}

#[tauri::command]
pub async fn delete_invoice_command(
    state: State<'_, AppState>,
    id: i32,
) -> AppResult<()> {
    state.invoice_service.delete_invoice(id).await
}