use crate::AppState;
use db::dtos::setting::{SettingsResponseDto, UpdateSettingsDto};
use service::AppResult;
use tauri::State;

// ✅ 1. Get All Settings
#[tauri::command]
pub async fn get_settings_command(
    state: State<'_, AppState>,
) -> AppResult<SettingsResponseDto> {
    state.setting_service.get_all().await
}

// ✅ 2. Update Multiple Settings
#[tauri::command]
pub async fn update_settings_command(
    state: State<'_, AppState>,
    payload: UpdateSettingsDto,
) -> AppResult<SettingsResponseDto> {
    state.setting_service.update_many(payload).await
}

// ✅ 3. Verify PIN (Jab user PIN daale)
#[tauri::command]
pub async fn verify_pin_command(
    state: State<'_, AppState>,
    pin_type: String, // "invoice_edit_pin" ya "payment_edit_pin"
    entered_pin: String,
) -> AppResult<bool> {
    let actual_pin = state.setting_service.get_by_key(&pin_type).await?;
    
    match actual_pin {
        Some(pin) if !pin.is_empty() => Ok(pin == entered_pin),
        _ => Ok(true), // Agar PIN set nahi hai, toh bypass allow karo
    }
}