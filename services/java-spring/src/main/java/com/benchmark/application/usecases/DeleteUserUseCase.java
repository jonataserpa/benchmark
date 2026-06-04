package com.benchmark.application.usecases;

import com.benchmark.domain.errors.DomainException;
import com.benchmark.domain.repositories.UserRepository;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class DeleteUserUseCase {

    private final UserRepository userRepository;

    public DeleteUserUseCase(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public void execute(UUID id) {
        if (userRepository.findById(id).isEmpty()) {
            throw new DomainException("NOT_FOUND", "Usuário não encontrado");
        }
        userRepository.delete(id);
    }
}
