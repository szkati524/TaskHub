package com.taskhub.TaskHub.security;

import com.taskhub.TaskHub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component("userSecurity")
@RequiredArgsConstructor
public class UserSecurity {

    private final UserRepository userRepository;

    public boolean isOwner(Long targetUserId,String authenticatedUsername) {
        if (targetUserId == null || authenticatedUsername == null) {
            return false;
        }
        return userRepository.findById(targetUserId)
                .map(user -> user.getUsername().equals(authenticatedUsername))
                .orElse(false);
    }
}
