package com.taskhub.TaskHub.service;

import com.taskhub.TaskHub.dto.UserRequestDto;
import com.taskhub.TaskHub.dto.UserResponseDto;
import com.taskhub.TaskHub.entity.Comment;
import com.taskhub.TaskHub.entity.Task;
import com.taskhub.TaskHub.entity.User;
import com.taskhub.TaskHub.enums.Role;
import com.taskhub.TaskHub.exception.ResourceNotFoundException;
import com.taskhub.TaskHub.repository.CommentRepository;
import com.taskhub.TaskHub.repository.TaskRepository;
import com.taskhub.TaskHub.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {
private static final String DELETED_USERNAME = "deleted_user";
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TaskRepository taskRepository;
    private final CommentRepository commentRepository;


    @Transactional
    public UserResponseDto createUser(UserRequestDto dto) {
        if (userRepository.findByUsername(dto.username()).isPresent()) {
            throw new ResourceNotFoundException("Użytkownik o nazwie " + dto.username() + " już istnieje");
        }
        User user = new User();
        user.setUsername(dto.username());
        user.setEmail(dto.email());
        user.setRole(dto.role() != null ? dto.role() : Role.ROLE_EMPLOYEE);
        if (dto.password() != null && !dto.password().isBlank()) {
            user.setPassword(passwordEncoder.encode(dto.password()));
        } else {
            throw new IllegalArgumentException("Hasło jest wymagane");
        }
        User savedUser = userRepository.save(user);
        return toDto(savedUser);
    }

    public UserResponseDto findById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Nie znaleziono użytkownika o Id: " + id));
        return toDto(user);
    }

    public List<UserResponseDto> findAllUsers() {
        return userRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public List<UserResponseDto> findUsersByRole(Role role) {
        return userRepository.findByRole(role).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public UserResponseDto updateUser(Long id, UserRequestDto dto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("nie znaleziono użytkownika o id: " + id));
        user.setUsername(dto.username());
        user.setEmail(dto.email());
        if (dto.password() != null && !dto.password().isBlank()) {
            user.setPassword(passwordEncoder.encode(dto.password()));
        }
        if (dto.role() != null) {
            user.setRole(dto.role());
        }
        return toDto(userRepository.save(user));
    }

    @Transactional
    public void deleteUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Nie znaleziono użytkownika o id: " + id));
        if (DELETED_USERNAME.equals(user.getUsername())) {
            throw new IllegalArgumentException("Nie można usunąć konta technicznego deleted_user");
        }
        for (Task task : taskRepository.findAll()) {
            boolean changed = false;
            if (user.equals(task.getAssignee())){
                task.setAssignee(null);
                changed = true;
            }


        if (user.equals(task.getReporter())) {
            task.setReporter(null);
            changed = true;
        }
        if (changed) {
            taskRepository.save(task);
        }
    }
   User fallbackAuthor = getOrCreateDeletedUser();
        for (Comment comment : commentRepository.findAll()){
            if (user.equals(comment.getAuthor())){
                comment.setAuthor(fallbackAuthor);
                commentRepository.save(comment);
            }
        }
        taskRepository.flush();
        commentRepository.flush();
        userRepository.delete(user);
}
private User getOrCreateDeletedUser(){
        return userRepository.findByUsername(DELETED_USERNAME).orElseGet(() -> {
            User deleted = new User();
            deleted.setUsername(DELETED_USERNAME);
            deleted.setEmail("deleted@local.invalid");
            deleted.setPassword(passwordEncoder.encode(java.util.UUID.randomUUID().toString()));
            deleted.setRole(Role.ROLE_EMPLOYEE);
            return userRepository.save(deleted);
        });
}

    private UserResponseDto toDto(User user){
       return new UserResponseDto(
               user.getId(),
               user.getUsername(),
               user.getEmail(),
               user.getRole()
       );
    }
}
