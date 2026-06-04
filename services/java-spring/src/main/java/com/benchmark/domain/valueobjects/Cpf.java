package com.benchmark.domain.valueobjects;

import com.benchmark.domain.errors.DomainException;

public final class Cpf {

    private final String value;

    private Cpf(String value) {
        this.value = value;
    }

    public static Cpf create(String raw) {
        String digits = raw.replaceAll("\\D", "");
        if (digits.length() != 11) {
            throw new DomainException("INVALID_CPF", "CPF deve conter 11 dígitos");
        }
        if (digits.matches("(\\d)\\1{10}")) {
            throw new DomainException("INVALID_CPF", "CPF inválido");
        }
        if (!validateCheckDigits(digits)) {
            throw new DomainException("INVALID_CPF", "CPF inválido");
        }
        return new Cpf(digits);
    }

    private static boolean validateCheckDigits(String digits) {
        int sum = 0;
        for (int i = 0; i < 9; i++) {
            sum += Character.getNumericValue(digits.charAt(i)) * (10 - i);
        }
        int remainder = (sum * 10) % 11;
        if (remainder == 10) {
            remainder = 0;
        }
        if (remainder != Character.getNumericValue(digits.charAt(9))) {
            return false;
        }

        sum = 0;
        for (int i = 0; i < 10; i++) {
            sum += Character.getNumericValue(digits.charAt(i)) * (11 - i);
        }
        remainder = (sum * 10) % 11;
        if (remainder == 10) {
            remainder = 0;
        }
        return remainder == Character.getNumericValue(digits.charAt(10));
    }

    public String getValue() {
        return value;
    }

    public String masked() {
        return "***.***." + value.substring(6, 9) + "-**";
    }
}
