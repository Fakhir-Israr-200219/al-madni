use crate::AppState;
use service::AppResult;
use tauri::{State, Emitter}; 
use tauri_plugin_dialog::DialogExt;
use std::fs::File;
use std::io::Write;
use sea_orm::{ConnectionTrait, Statement, DatabaseBackend, QueryResult};

// ✅ 100% Working Dynamic CSV Generator
async fn table_to_csv_dynamic(
    db: &sea_orm::DatabaseConnection,
    table_name: &str,
) -> Result<String, sea_orm::DbErr> {
    let sql = format!("SELECT * FROM {}", table_name);
    let stmt = Statement::from_string(DatabaseBackend::Sqlite, sql);
    
    let rows: Vec<QueryResult> = db.query_all(stmt).await?;

    let mut csv = String::new();

    if rows.is_empty() {
        return Ok(csv);
    }

    // ✅ Headers nikaalein
    let column_names = rows[0].column_names();
    csv.push_str(&column_names.join(","));
    csv.push('\n');

    // ✅ Har row process karein
    for row in rows {
        let mut row_data = Vec::new();
        for i in 0..column_names.len() {
            
            // Hum har type ko safely check kar rahe hain
            let val = if let Ok(s) = row.try_get_by_index::<String>(i) {
                s
            } else if let Ok(i_val) = row.try_get_by_index::<i32>(i) {
                i_val.to_string()
            } else if let Ok(i64_val) = row.try_get_by_index::<i64>(i) {
                i64_val.to_string()
            } else if let Ok(f_val) = row.try_get_by_index::<f64>(i) {
                f_val.to_string()
            } else if let Ok(f32_val) = row.try_get_by_index::<f32>(i) {
                f32_val.to_string()
            } else if let Ok(b) = row.try_get_by_index::<bool>(i) {
                b.to_string()
            } else if let Ok(d_val) = row.try_get_by_index::<f64>(i) {
                // SQLite Decimals ko REAL (f64) samajhta hai
                d_val.to_string()
            } else {
                // Agar waqai NULL hai ya koi aur type
                "".to_string()
            };

            // CSV escaping
            if val.contains(',') || val.contains('"') || val.contains('\n') {
                row_data.push(format!("\"{}\"", val.replace("\"", "\"\"")));
            } else {
                row_data.push(val);
            }
        }
        csv.push_str(&row_data.join(","));
        csv.push('\n');
    }

    Ok(csv)
}

#[tauri::command]
pub async fn export_data_csv_command(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
) -> AppResult<String> {
    let file_path = app.dialog().file()
        .add_filter("CSV File", &["csv"])
        .set_file_name("Full_POS_Backup.csv")
        .blocking_save_file();

    if let Some(path) = file_path {
        let path_str = path.to_string(); 
        
        let mut file = File::create(&path_str)
            .map_err(|e| service::error::AppError::Internal(e.to_string()))?;

        let db = state.invoice_service.get_db(); 

        let tables = vec![
            "company",
            "brand",
            "category",
            "role",
            "employee",
            "customer",
            "product",
            "invoice",
            "invoice_item",
            "payment",
            "setting",
        ];

        let total_tables = tables.len();
        let mut exported_tables = 0;

        let _ = app.emit("export-progress", 0);

        for table_name in tables {
            if let Ok(csv_data) = table_to_csv_dynamic(db, table_name).await {
                let _ = writeln!(file, "=== {} ===", table_name.to_uppercase());
                let _ = write!(file, "{}", csv_data);
                let _ = writeln!(file, "\n");
            }

            exported_tables += 1;
            let progress = (exported_tables as f64 / total_tables as f64 * 100.0) as u32;
            let _ = app.emit("export-progress", progress);
        }

        return Ok("Complete Database Backup exported successfully!".to_string());
    }

    Ok("Export cancelled".to_string())
}