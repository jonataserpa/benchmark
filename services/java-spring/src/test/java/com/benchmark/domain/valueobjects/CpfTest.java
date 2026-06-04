package com.benchmark.domain.valueobjects;

import com.benchmark.domain.errors.DomainException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CpfTest {

    @Test
    void shouldAcceptValidCpf() {
        Cpf cpf = Cpf.create("52998224725");
        assertEquals("52998224725", cpf.getValue());
    }

    @Test
    void shouldAcceptFormattedCpf() {
        Cpf cpf = Cpf.create("529.982.247-25");
        assertEquals("52998224725", cpf.getValue());
    }

    @Test
    void shouldRejectInvalidCheckDigits() {
        assertThrows(DomainException.class, () -> Cpf.create("12345678901"));
    }

    @Test
    void shouldRejectRepeatedDigits() {
        assertThrows(DomainException.class, () -> Cpf.create("11111111111"));
    }

    @Test
    void shouldRejectWrongLength() {
        assertThrows(DomainException.class, () -> Cpf.create("123456789"));
    }

    @Test
    void shouldMaskCpf() {
        Cpf cpf = Cpf.create("52998224725");
        assertEquals("***.***.247-**", cpf.masked());
    }
}
