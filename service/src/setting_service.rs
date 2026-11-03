use crate::error::AppResult;
use db::RepoContainer;
use db::dtos::setting::{SettingsResponseDto, UpdateSettingsDto};
use std::sync::Arc;

pub struct SettingService {
    repos: Arc<RepoContainer>,
}

impl SettingService {
    pub fn new(repos: Arc<RepoContainer>) -> Self {
        Self { repos }
    }

    pub async fn get_all(&self) -> AppResult<SettingsResponseDto> {
        Ok(self.repos.setting.get_all().await?)
    }

    pub async fn get_by_key(&self, key: &str) -> AppResult<Option<String>> {
        Ok(self.repos.setting.get_by_key(key).await?)
    }

    pub async fn update_many(&self, dto: UpdateSettingsDto) -> AppResult<SettingsResponseDto> {
        self.repos.setting.set_many(dto.settings).await?;
        self.get_all().await
    }
}