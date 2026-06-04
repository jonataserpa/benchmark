use crate::domain::errors::DomainError;

#[derive(Debug, Clone)]
pub struct Cpf {
    value: String,
}

impl Cpf {
    pub fn create(raw: &str) -> Result<Self, DomainError> {
        let digits: String = raw.chars().filter(|c| c.is_ascii_digit()).collect();
        if digits.len() != 11 {
            return Err(DomainError::new("INVALID_CPF", "CPF deve conter 11 dígitos"));
        }
        if digits.chars().all(|c| c == digits.chars().next().unwrap()) {
            return Err(DomainError::new("INVALID_CPF", "CPF inválido"));
        }
        if !Self::validate_check_digits(&digits) {
            return Err(DomainError::new("INVALID_CPF", "CPF inválido"));
        }
        Ok(Self { value: digits })
    }

    fn validate_check_digits(digits: &str) -> bool {
        let bytes = digits.as_bytes();
        let mut sum: u32 = 0;
        for i in 0..9 {
            sum += (bytes[i] - b'0') as u32 * (10 - i as u32);
        }
        let mut remainder = (sum * 10) % 11;
        if remainder == 10 {
            remainder = 0;
        }
        if remainder != (bytes[9] - b'0') as u32 {
            return false;
        }

        sum = 0;
        for i in 0..10 {
            sum += (bytes[i] - b'0') as u32 * (11 - i as u32);
        }
        remainder = (sum * 10) % 11;
        if remainder == 10 {
            remainder = 0;
        }
        remainder == (bytes[10] - b'0') as u32
    }

    pub fn value(&self) -> &str {
        &self.value
    }

    pub fn masked(&self) -> String {
        format!("***.***.{}-**", &self.value[6..9])
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::errors::DomainError;

    #[test]
    fn should_accept_valid_cpf() {
        let cpf = Cpf::create("52998224725").unwrap();
        assert_eq!(cpf.value(), "52998224725");
    }

    #[test]
    fn should_accept_cpf_with_formatting() {
        let cpf = Cpf::create("529.982.247-25").unwrap();
        assert_eq!(cpf.value(), "52998224725");
    }

    #[test]
    fn should_reject_invalid_check_digits() {
        assert!(matches!(
            Cpf::create("12345678901"),
            Err(DomainError { code, .. }) if code == "INVALID_CPF"
        ));
    }

    #[test]
    fn should_reject_repeated_digits() {
        assert!(matches!(
            Cpf::create("11111111111"),
            Err(DomainError { code, .. }) if code == "INVALID_CPF"
        ));
    }

    #[test]
    fn should_reject_wrong_length() {
        assert!(matches!(
            Cpf::create("123456789"),
            Err(DomainError { code, .. }) if code == "INVALID_CPF"
        ));
    }

    #[test]
    fn should_mask_cpf() {
        let cpf = Cpf::create("52998224725").unwrap();
        assert_eq!(cpf.masked(), "***.***.247-**");
    }
}
