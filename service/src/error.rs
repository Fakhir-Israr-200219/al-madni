// G:\POS\service\src\error.rs

use serde::Serialize;
use sea_orm::DbErr;

#[derive(Debug, Serialize)]
#[serde(tag = "type", content = "message")] // Frontend par sukoon se parse hoga
pub enum AppError {
    Database(String),
    Validation(String),
    NotFound(String),
    Internal(String),
}

// 🔥 Yeh hy ASLI JADU (From Trait)
// Yeh SeaORM ke DbErr ko automatic AppError::Database mein convert kar dega
impl From<DbErr> for AppError {
    fn from(err: DbErr) -> Self {
        eprintln!("Central Logger [DB ERROR]: {:?}", err); // Central log ek hi jagah!
        AppError::Database(err.to_string())
    }
}

// Convenience type alias taake baar-baar lamba Result na likhna pare
pub type AppResult<T> = Result<T, AppError>;