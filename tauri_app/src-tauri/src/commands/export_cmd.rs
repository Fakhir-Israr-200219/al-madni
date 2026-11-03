use crate::AppState;
use service::AppResult;
use tauri::{State, Emitter}; 
use tauri_plugin_dialog::DialogExt;
use std::fs::File;
use std::io::Write;
use sea_orm::{ConnectionTrait, Statement, DatabaseBackend};

async fn table_to_csv(
    db: &sea_orm::DatabaseConnection,
    table_name: &str,
    headers: &[&str],
) -> Result<String, sea_orm::DbErr> {
    let sql = format!("SELECT * FROM {}", table_name);
    let stmt = Statement::from_string(DatabaseBackend::Sqlite, sql);
    let rows = db.query_all(stmt).await?;

    let mut csv = String::new();
    // Headers (Column names)
    csv.push_str(&headers.join(","));
    csv.push('\n');

    for row in rows {
        let mut row_data = Vec::new();
        for (i, _) in headers.iter().enumerate() {
            let val: String = row.try_get_by_index(i).unwrap_or_else(|_| "NULL".to_string());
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

        // ✅ Ab ye error nahi dega
        let db = state.invoice_service.get_db(); 

        let tables = vec![
            ("company", vec!["id", "name", "email", "phone", "address", "city", "logo_url", "is_active", "created_at", "updated_at"]),
            ("brand", vec!["id", "name", "description", "is_active", "company_id", "created_at", "updated_at"]),
            ("category", vec!["id", "name", "description", "is_active", "created_at", "updated_at"]),
            ("role", vec!["id", "name", "description", "is_active", "created_at", "updated_at"]),
            ("employee", vec!["id", "name", "email", "phone", "role_id", "pin_code", "is_active", "created_at", "updated_at"]),
            ("customer", vec!["id", "name", "phone", "whatsapp_number", "email", "address", "area", "city", "postal_code", "employee_id", "is_active", "created_at", "updated_at"]),
            ("product", vec!["id", "name", "sku", "barcode", "description", "cost_price", "selling_price", "quantity", "min_stock_alert", "unit", "image_url", "is_active", "created_at", "updated_at", "brand_id", "company_id", "category_id"]),
            ("invoice", vec!["id", "invoice_number", "customer_id", "employee_id", "total_amount", "discount_amount", "tax_amount", "grand_total", "due_amount", "status", "created_at", "updated_at"]),
            ("invoice_item", vec!["id", "invoice_id", "product_id", "quantity", "unit_price", "discount_percentage", "manual_discount", "total_discount", "subtotal"]),
            ("payment", vec!["id", "invoice_id", "customer_id", "employee_id", "amount", "payment_method", "payment_date", "note", "created_at", "updated_at"]),
            ("setting", vec!["id", "key", "value", "created_at", "updated_at"]),
        ];

        let total_tables = tables.len();
        let mut exported_tables = 0;

        let _ = app.emit("export-progress", 0);

        for (table_name, headers) in tables {
            if let Ok(csv_data) = table_to_csv(db, table_name, &headers).await {
                // ✅ Headings hata di hain, sirf data likh rahe hain
                let _ = write!(file, "{}", csv_data);
                // Do table ke darmiyan ek khali line (Blank line)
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