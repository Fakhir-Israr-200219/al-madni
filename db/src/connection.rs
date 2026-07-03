
use sea_orm::{Database, DatabaseConnection, DbErr};

pub async fn establish_connection() -> Result<DatabaseConnection, DbErr> {
    // Agar file na ho to SQLite khud bana dega cats.db
    let db_url = "sqlite://cats.db?mode=rwc";
    Database::connect(db_url).await
}
