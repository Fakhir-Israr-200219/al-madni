use crate::AppState;
use db::dtos::invoice::PrintBatchResponseDto;
use serde::Deserialize;
use yeib_print::{
    list_printers, print_page_sources, PrintColorMode, PrintJobSpec, PrintOrientation,
    PrintPaperSize, PrintScaleMode,
};
// =====================================================
// 1. PRINT BATCH FETCH COMMAND
// =====================================================
//use chrono::Datelike; // ✅ Datelike import zaroori hai
#[tauri::command]
pub async fn get_print_batch_command(
    state: tauri::State<'_, AppState>,
    invoice_id: i32,
) -> Result<PrintBatchResponseDto, String> {
    // 1. Selected invoice fetch karein
    let invoice = state
        .invoice_service
        .fetch_invoice_with_line_items(invoice_id)
        .await
        .map_err(|e| format!("{:?}", e))?;

    let target_customer = invoice.invoice.customer_id;
    let target_date = invoice.invoice.created_at.date();

    println!("--------------------------------------------------");
    println!("🔍 TARGET: Customer ID: {:?}, Date: {:?}", target_customer, target_date);

    // 2. Saari invoices fetch karein
    let all_invoices = state
        .invoice_service
        .fetch_all_invoices(None)
        .await
        .map_err(|e| format!("{:?}", e))?;

    println!("📊 Total invoices in database: {}", all_invoices.len());

    let mut matching_invoice_ids = Vec::new();
    
    for inv in &all_invoices {
        let is_same_customer = inv.customer_id == target_customer;
        let inv_date = inv.created_at.date();
        let is_same_date = inv_date == target_date;

        // ✅ Debugging ke liye har invoice print karein
        if is_same_customer {
            println!("👤 Customer match: Invoice ID: {}, Date: {:?}, Date match: {}", inv.id, inv.created_at, is_same_date);
        }

        if is_same_customer && is_same_date {
            println!("✅ MATCH MILA! Invoice ID: {}", inv.id);
            matching_invoice_ids.push(inv.id);
        }
    }

    println!("🎯 Total matching invoices found: {}", matching_invoice_ids.len());

    let mut invoices_with_items = Vec::new();
    let mut total_items = 0;

    // 3. Har matching invoice ke items fetch karein
    for inv_id in matching_invoice_ids {
        let full_invoice = state
            .invoice_service
            .fetch_invoice_with_line_items(inv_id)
            .await
            .map_err(|e| format!("{:?}", e))?;
        
        println!("📦 Invoice ID: {}, Items count: {}", inv_id, full_invoice.items.len());
        
        total_items += full_invoice.items.len();
        invoices_with_items.push(full_invoice);
    }

    println!("✅ Final Response: {} invoices, {} items total", invoices_with_items.len(), total_items);
    println!("--------------------------------------------------");

    // 4. Paper Size decide karein
    let paper_size = if total_items > 8 { "a4" } else { "a5" };

    Ok(PrintBatchResponseDto {
        invoices: invoices_with_items,
        total_items,
        suggested_paper_size: paper_size.to_string(),
    })
}

// =====================================================
// 2. ACTUAL DIRECT PRINT COMMAND
// =====================================================
#[derive(Deserialize)]
pub struct PrintRequest {
    pub printer_name: Option<String>,
    pub paper_size: String,
    pub pages: Vec<String>, // Base64 encoded images
}

#[tauri::command]
pub async fn print_invoice_direct(payload: PrintRequest) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        // 1. Paper size set karein
        let paper = match payload.paper_size.to_lowercase().as_str() {
            "a5" => PrintPaperSize::A5,
            _ => PrintPaperSize::A4,
        };

        // 2. Default Printer dhoondein
        let printer_name = payload.printer_name.unwrap_or_else(|| {
            list_printers()
                .unwrap_or_default()
                .into_iter()
                .find(|p| p.is_default)
                .map(|p| p.name)
                .unwrap_or_else(|| "Microsoft Print to PDF".to_string())
        });

        // 3. Print Job Spec banayein
        let spec = PrintJobSpec {
            printer_name,
            document_title: "Invoice Print".to_string(),
            copies: 1,
            paper_size: paper,
            orientation: PrintOrientation::Portrait,
            color_mode: PrintColorMode::Color,
            scale_mode: PrintScaleMode::Fit,
            collate: true,
            page_range: "".to_string(),
        };

        // 4. Print karein
        let result = print_page_sources(&spec, &payload.pages)
            .map_err(|e| format!("Print failed: {}", e))?;

        Ok(format!(
            "Successfully printed {} pages to {}",
            result.pages_printed, result.printer_name
        ))
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}
