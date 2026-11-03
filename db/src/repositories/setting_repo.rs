use sea_orm::{
    ActiveValue, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, Set,
    prelude::*, sqlx::types::chrono,
};
use crate::dtos::setting::{SettingDto, SettingsResponseDto};
use crate::entities::setting::{
    ActiveModel, Column as SettingsColumn, Entity as Settings, Model as SettingsModel,
};

pub struct SettingRepository {
    db: DatabaseConnection,
}

impl SettingRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // ✅ 1. Get All (HashMap format mein)
    pub async fn get_all(&self) -> Result<SettingsResponseDto, DbErr> {
        let rows = Settings::find().all(&self.db).await?;
        let map = rows.into_iter().map(|r| (r.key, r.value)).collect();
        Ok(SettingsResponseDto { settings: map })
    }

    // ✅ 2. Get Single Key
    pub async fn get_by_key(&self, key: &str) -> Result<Option<String>, DbErr> {
        let result = Settings::find()
            .filter(SettingsColumn::Key.eq(key))
            .one(&self.db)
            .await?;
        Ok(result.map(|r| r.value))
    }

    // ✅ 3. Set Single Key (Upsert)
    pub async fn set(&self, key: &str, value: &str) -> Result<(), DbErr> {
        let existing = Settings::find()
            .filter(SettingsColumn::Key.eq(key))
            .one(&self.db)
            .await?;

        match existing {
            Some(model) => {
                let mut active: ActiveModel = model.into();
                active.value = Set(value.to_string());
                active.updated_at = Set(Some(chrono::Utc::now().naive_utc()));
                active.update(&self.db).await?;
            }
            None => {
                ActiveModel {
                    id: ActiveValue::NotSet,
                    key: Set(key.to_string()),
                    value: Set(value.to_string()),
                    created_at: Set(chrono::Utc::now().naive_utc()),
                    updated_at: ActiveValue::NotSet,
                }
                .insert(&self.db)
                .await?;
            }
        }
        Ok(())
    }

    // ✅ 4. Bulk Set
    pub async fn set_many(&self, settings: Vec<SettingDto>) -> Result<(), DbErr> {
        for s in settings {
            self.set(&s.key, &s.value).await?;
        }
        Ok(())
    }
}