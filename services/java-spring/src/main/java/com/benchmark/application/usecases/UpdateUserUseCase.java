package com.benchmark.application.usecases;

import com.benchmark.domain.entities.Gender;
import com.benchmark.domain.entities.MaritalStatus;
import com.benchmark.domain.entities.Role;
import com.benchmark.domain.entities.User;
import com.benchmark.domain.errors.DomainException;
import com.benchmark.domain.repositories.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.UUID;

@Service
public class UpdateUserUseCase {

    private final UserRepository userRepository;

    public UpdateUserUseCase(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User execute(UUID id, UpdateUserInput input, UUID requesterId, Role requesterRole) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new DomainException("NOT_FOUND", "Usuário não encontrado"));

        if (!user.canBeModifiedBy(requesterId, requesterRole)) {
            throw new DomainException("FORBIDDEN", "Acesso negado");
        }

        if (input.email() != null && !input.email().equalsIgnoreCase(user.getEmail())) {
            if (userRepository.findByEmail(input.email()).isPresent()) {
                throw new DomainException("CONFLICT", "Email já cadastrado");
            }
        }

        UserRepository.UpdateUserData data = new UserRepository.UpdateUserData(
                input.name(),
                input.birthDate(),
                input.gender(),
                input.maritalStatus(),
                input.email(),
                input.phone()
        );

        return userRepository.update(id, data);
    }

    public record UpdateUserInput(
            String name,
            LocalDate birthDate,
            Gender gender,
            MaritalStatus maritalStatus,
            String email,
            String phone
    ) {}
}
