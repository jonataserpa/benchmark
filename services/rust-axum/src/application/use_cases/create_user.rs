use chrono::NaiveDate;
use std::sync::Arc;

use crate::domain::entities::user::{Gender, MaritalStatus, Role, User};
use crate::domain::errors::DomainError;
use crate::domain::repositories::{CreateUserData, PasswordHasher, UserRepository};
use crate::domain::value_objects::cpf::Cpf;

pub struct CreateUserUseCase {
    user_repo: Arc<dyn UserRepository>,
    password_hasher: Arc<dyn PasswordHasher>,
}

impl CreateUserUseCase {
    pub fn new(
        user_repo: Arc<dyn UserRepository>,
        password_hasher: Arc<dyn PasswordHasher>,
    ) -> Self {
        Self {
            user_repo,
            password_hasher,
        }
    }

    pub async fn execute(
        &self,
        name: String,
        cpf: String,
        birth_date: &str,
        gender: Gender,
        marital_status: MaritalStatus,
        email: String,
        phone: Option<String>,
        password: String,
        role: Option<Role>,
    ) -> Result<User, DomainError> {
        let cpf_vo = Cpf::create(&cpf)?;
        Self::validate_age(birth_date)?;

        if self
            .user_repo
            .find_by_cpf(cpf_vo.value())
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?
            .is_some()
        {
            return Err(DomainError::new("CONFLICT", "CPF já cadastrado"));
        }

        if self
            .user_repo
            .find_by_email(&email)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?
            .is_some()
        {
            return Err(DomainError::new("CONFLICT", "Email já cadastrado"));
        }

        let password_hash = self
            .password_hasher
            .hash(&password)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))?;

        let birth_date = NaiveDate::parse_from_str(birth_date, "%Y-%m-%d")
            .map_err(|_| DomainError::new("VALIDATION_ERROR", "Data de nascimento inválida"))?;

        let data = CreateUserData {
            name,
            cpf: cpf_vo.value().to_string(),
            birth_date,
            gender,
            marital_status,
            email,
            phone,
            password_hash,
            role: role.unwrap_or(Role::User),
        };

        self.user_repo
            .create(data)
            .await
            .map_err(|e| DomainError::new("INTERNAL_ERROR", e.to_string()))
    }

    fn validate_age(birth_date: &str) -> Result<(), DomainError> {
        let birth = NaiveDate::parse_from_str(birth_date, "%Y-%m-%d")
            .map_err(|_| DomainError::new("VALIDATION_ERROR", "Data de nascimento inválida"))?;
        let today = chrono::Utc::now().date_naive();
        let mut age = today.year() - birth.year();
        let month_diff = today.month() as i32 - birth.month() as i32;
        if month_diff < 0 || (month_diff == 0 && today.day() < birth.day()) {
            age -= 1;
        }
        if age < 18 {
            return Err(DomainError::new(
                "VALIDATION_ERROR",
                "Usuário deve ter pelo menos 18 anos",
            ));
        }
        Ok(())
    }
}

use chrono::Datelike;
