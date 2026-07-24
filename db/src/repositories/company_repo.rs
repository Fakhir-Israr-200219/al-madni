use sea_orm::*;
use crate::entities::company::{Entity as Company, Model as CompanyModel, ActiveModel};
use serde::Deserialize;

#[derive(Deserialize)]
pub struct CreateCompanyInput {
    pub name: String,
    pub phone: Option<String>,
}

#[derive(Deserialize)]
pub struct UpdateCompanyInput {
    pub id: i32,
    pub name: String,
    pub phone: Option<String>,
}

pub struct CompanyRepository {
    db: DatabaseConnection,
}

impl CompanyRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    pub async fn create(&self, input: CreateCompanyInput) -> Result<CompanyModel, DbErr> {
        
        let new_company = ActiveModel {
            id: NotSet, 
            name: Set(input.name),
            phone: Set(input.phone),
            ..Default::default()
        };
        
        new_company.insert(&self.db).await
    }

    // 2. Get All Companies
    pub async fn get_all(&self) -> Result<Vec<CompanyModel>, DbErr> {
        Company::find().all(&self.db).await
    }

    // 3. Update Company
    pub async fn update(&self, input: UpdateCompanyInput) -> Result<CompanyModel, DbErr> {
        let company: Option<ActiveModel> = Company::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match company {
            Some(mut db_company) => {
                db_company.name = Set(input.name);
                db_company.phone = Set(input.phone);
                db_company.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Company not found".to_owned())),
        }
    }

    pub async fn get_by_id(&self, id: i32) -> Result<Option<CompanyModel>, DbErr> {
        Company::find_by_id(id).one(&self.db).await
    }

    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Company::delete_by_id(id).exec(&self.db).await
    }
}