// use sea_orm::{Database, DatabaseConnection, DbErr};

// pub async fn establish_connection() -> Result<DatabaseConnection, DbErr> {
//     // Agar file na ho to SQLite khud bana dega cats.db
//     let db_url = "sqlite://cats.db?mode=rwc";
//     Database::connect(db_url).await
// }

use sea_orm::{Database, DatabaseConnection, DbErr};
use std::path::Path;

pub async fn establish_connection(db_path: &Path) -> Result<DatabaseConnection, DbErr> {
    let db_url = format!(
        "sqlite://{}?mode=rwc", 
        db_path.to_string_lossy().replace("\\", "/")
    );
    println!("📂 Database path: {}", db_url);
    Database::connect(db_url).await
}
