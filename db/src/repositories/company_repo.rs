use sea_orm::*;
use crate::entities::company::{Entity as Company, Model as CompanyModel, ActiveModel,Column as CompanyColumn};
use crate::dtos::company::{CreateCompanyInput, UpdateCompanyInput};

pub struct CompanyRepository {
    db: DatabaseConnection,
}

impl CompanyRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    // 1. Create Company — all fields
    pub async fn create(&self, input: CreateCompanyInput) -> Result<CompanyModel, DbErr> {
        let is_active = input.is_active.unwrap_or(true); // default true

        let new_company = ActiveModel {
            id: NotSet,
            name: Set(input.name),
            email: Set(input.email),
            phone: Set(input.phone),
            address: Set(input.address),
            city: Set(input.city),
            logo_url: Set(input.logo_url),
            is_active: Set(is_active),
            created_at: NotSet,   // DB will set default
            updated_at: NotSet,
        };

        new_company.insert(&self.db).await
    }

    // 2. Get All Companies
    pub async fn get_all(&self) -> Result<Vec<CompanyModel>, DbErr> {
        Company::find().order_by_desc(CompanyColumn::Id).all(&self.db).await
    }

    // 3. Update Company — all fields
    pub async fn update(&self, input: UpdateCompanyInput) -> Result<CompanyModel, DbErr> {
        let company: Option<ActiveModel> = Company::find_by_id(input.id)
            .one(&self.db)
            .await?
            .map(Into::into);

        match company {
            Some(mut db_company) => {
                db_company.name = Set(input.name);
                db_company.email = Set(input.email);
                db_company.phone = Set(input.phone);
                db_company.address = Set(input.address);
                db_company.city = Set(input.city);
                db_company.logo_url = Set(input.logo_url);
                if let Some(active) = input.is_active {
                    db_company.is_active = Set(active);
                }
                // updated_at automatically set to now in migration? We'll set it explicitly.
                db_company.updated_at = Set(Some(chrono::Utc::now().naive_utc()));

                db_company.update(&self.db).await
            }
            None => Err(DbErr::RecordNotFound("Company not found".to_owned())),
        }
    }

    // 4. Get By ID
    pub async fn get_by_id(&self, id: i32) -> Result<Option<CompanyModel>, DbErr> {
        Company::find_by_id(id).one(&self.db).await
    }

    // 5. Delete
    pub async fn delete(&self, id: i32) -> Result<DeleteResult, DbErr> {
        Company::delete_by_id(id).exec(&self.db).await
    }
}