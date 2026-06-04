use async_trait::async_trait;

use crate::domain::repositories::PasswordHasher;

pub struct BcryptPasswordHasher {
    rounds: u32,
}

impl BcryptPasswordHasher {
    pub fn new(rounds: u32) -> Self {
        Self { rounds }
    }
}

#[async_trait]
impl PasswordHasher for BcryptPasswordHasher {
    async fn hash(&self, password: &str) -> Result<String, bcrypt::BcryptError> {
        bcrypt::hash(password, self.rounds)
    }

    async fn compare(&self, password: &str, hash: &str) -> Result<bool, bcrypt::BcryptError> {
        bcrypt::verify(password, hash)
    }
}
