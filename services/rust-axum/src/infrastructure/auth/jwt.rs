use jsonwebtoken::{DecodingKey, EncodingKey, Header, Validation, Algorithm};
use rsa::pkcs8::{DecodePrivateKey, DecodePublicKey, EncodePrivateKey, EncodePublicKey, LineEnding};
use rsa::RsaPrivateKey;
use serde::{Deserialize, Serialize};

use crate::domain::entities::user::Role;
use crate::domain::repositories::{TokenPayload, TokenService};

#[derive(Debug, Serialize, Deserialize)]
struct Claims {
    sub: String,
    email: String,
    role: Role,
    exp: i64,
    iat: i64,
}

pub struct JwtTokenService {
    encoding_key: EncodingKey,
    decoding_key: DecodingKey,
    access_expires_in: i64,
}

impl JwtTokenService {
    pub fn new(
        private_key_pem: &str,
        public_key_pem: &str,
        access_expires_in: i64,
    ) -> Result<Self, Box<dyn std::error::Error + Send + Sync>> {
        let (private_pem, public_pem) = if private_key_pem.is_empty() || public_key_pem.is_empty() {
            let mut rng = rand::thread_rng();
            let private_key = RsaPrivateKey::new(&mut rng, 2048)?;
            let public_key = private_key.to_public_key();
            (
                private_key.to_pkcs8_pem(LineEnding::LF)?.to_string(),
                public_key.to_public_key_pem(LineEnding::LF)?.to_string(),
            )
        } else {
            (
                private_key_pem.replace("\\n", "\n"),
                public_key_pem.replace("\\n", "\n"),
            )
        };

        // Validate keys
        RsaPrivateKey::from_pkcs8_pem(&private_pem)?;
        rsa::RsaPublicKey::from_public_key_pem(&public_pem)?;

        Ok(Self {
            encoding_key: EncodingKey::from_rsa_pem(private_pem.as_bytes())?,
            decoding_key: DecodingKey::from_rsa_pem(public_pem.as_bytes())?,
            access_expires_in,
        })
    }
}

impl TokenService for JwtTokenService {
    fn generate_access_token(
        &self,
        payload: &TokenPayload,
    ) -> Result<String, jsonwebtoken::errors::Error> {
        let now = chrono::Utc::now().timestamp();
        let claims = Claims {
            sub: payload.sub.to_string(),
            email: payload.email.clone(),
            role: payload.role,
            iat: now,
            exp: now + self.access_expires_in,
        };

        jsonwebtoken::encode(
            &Header::new(Algorithm::RS256),
            &claims,
            &self.encoding_key,
        )
    }

    fn generate_refresh_token(&self) -> String {
        use rand::RngCore;
        let mut bytes = [0u8; 64];
        rand::thread_rng().fill_bytes(&mut bytes);
        hex::encode(bytes)
    }

    fn verify_access_token(&self, token: &str) -> Result<TokenPayload, jsonwebtoken::errors::Error> {
        let mut validation = Validation::new(Algorithm::RS256);
        validation.validate_exp = true;

        let token_data = jsonwebtoken::decode::<Claims>(token, &self.decoding_key, &validation)?;

        Ok(TokenPayload {
            sub: uuid::Uuid::parse_str(&token_data.claims.sub).map_err(|_| {
                jsonwebtoken::errors::Error::from(jsonwebtoken::errors::ErrorKind::InvalidToken)
            })?,
            email: token_data.claims.email,
            role: token_data.claims.role,
        })
    }
}
