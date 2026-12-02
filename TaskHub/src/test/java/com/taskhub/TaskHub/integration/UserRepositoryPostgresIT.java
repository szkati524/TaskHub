package com.taskhub.TaskHub.integration;

import com.taskhub.TaskHub.entity.User;
import com.taskhub.TaskHub.enums.Role;
import com.taskhub.TaskHub.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestClassOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.show-sql=true"
})
@AutoConfigureTestDatabase(
        replace = AutoConfigureTestDatabase.Replace.NONE
)
@ActiveProfiles("test")
public class UserRepositoryPostgresIT extends AbstractPostgresTestcontainer{
@Autowired
    private UserRepository userRepository;

    @Test
    void shouldSaveUserAndFindByUsernameInPostgres(){
    User user = User.builder()
            .username("admin_postgres")
            .email("admin@taskhub.com")
            .password("encodedPassword")
            .role(Role.ROLE_ADMIN)
            .build();
    userRepository.save(user);
        Optional<User> found = userRepository.findByUsername("admin_postgres");
        assertThat(found).isPresent();
        assertThat(found.get().getEmail()).isEqualTo("admin@taskhub.com");
}
@Test
    void shouldFindUsersByRoleInPostgres(){
        User u1 = User.builder().username("emp1").email("emp1@taskhub.com").password("p1").role(Role.ROLE_EMPLOYEE).build();
        User u2 = User.builder().username("emp2").email("emp2@taskhub.com").password("p2").role(Role.ROLE_EMPLOYEE).build();
        User u3 = User.builder().username("emp3").email("emp3@taskhub.com").password("p3").role(Role.ROLE_PM).build();
        userRepository.saveAll(List.of(u1,u2,u3));
        List<User> employees = userRepository.findByRole(Role.ROLE_EMPLOYEE);
        assertThat(employees)
                .hasSize(2)
                .extracting(User::getUsername)
                .containsExactlyInAnyOrder("emp1","emp2");
}

}
