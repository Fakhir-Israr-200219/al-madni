use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SettingDto {
    pub key: String,
    pub value: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UpdateSettingsDto {
    pub settings: Vec<SettingDto>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SettingsResponseDto {
    pub settings: std::collections::HashMap<String, String>,
}