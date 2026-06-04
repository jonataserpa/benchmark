package com.benchmark.application.usecases;

import com.benchmark.domain.entities.Gender;
import com.benchmark.domain.entities.MaritalStatus;
import com.benchmark.domain.entities.Role;
import com.benchmark.domain.entities.User;
import com.benchmark.domain.errors.DomainException;
import com.benchmark.domain.repositories.PasswordHasher;
import com.benchmark.domain.repositories.UserRepository;
import com.benchmark.domain.valueobjects.Cpf;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Period;

@Service
public class CreateUserUseCase {

    private final UserRepository userRepository;
    private final PasswordHasher passwordHasher;

    public CreateUserUseCase(UserRepository userRepository, PasswordHasher passwordHasher) {
        this.userRepository = userRepository;
        this.passwordHasher = passwordHasher;
    }

    public User execute(CreateUserInput input) {
        Cpf cpf = Cpf.create(input.cpf());
        validateAge(input.birthDate());

        if (userRepository.findByCpf(cpf.getValue()).isPresent()) {
            throw new DomainException("CONFLICT", "CPF já cadastrado");
        }
        if (userRepository.findByEmail(input.email()).isPresent()) {
            throw new DomainException("CONFLICT", "Email já cadastrado");
        }

        String passwordHash = passwordHasher.hash(input.password());
        Role role = input.role() != null ? input.role() : Role.USER;

        UserRepository.CreateUserData data = new UserRepository.CreateUserData(
                input.name(),
                cpf.getValue(),
                input.birthDate(),
                input.gender(),
                input.maritalStatus(),
                input.email(),
                input.phone(),
                passwordHash,
                role
        );

        return userRepository.create(data);
    }

    private void validateAge(LocalDate birthDate) {
        int age = Period.between(birthDate, LocalDate.now()).getYears();
        if (age < 18) {
            throw new DomainException("VALIDATION_ERROR", "Usuário deve ter pelo menos 18 anos");
        }
    }

    public record CreateUserInput(
            String name,
            String cpf,
            LocalDate birthDate,
            Gender gender,
            MaritalStatus maritalStatus,
            String email,
            String phone,
            String password,
            Role role
    ) {}
}
