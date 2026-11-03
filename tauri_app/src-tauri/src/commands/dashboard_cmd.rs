use crate::AppState;
use db::dtos::dashboard::DashboardOverviewDto;
use service::AppResult;
use tauri::State;

#[tauri::command]
pub async fn get_dashboard_overview_command(
    state: State<'_, AppState>,
) -> AppResult<DashboardOverviewDto> {
    state.dashboard_service.get_dashboard_overview().await
}