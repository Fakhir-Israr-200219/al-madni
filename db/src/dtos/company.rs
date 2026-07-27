use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct CreateCompanyInput {
    pub name: String,
    pub phone: Option<String>,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct UpdateCompanyInput {
    pub id: i32,
    pub name: String,
    pub phone: Option<String>,
}