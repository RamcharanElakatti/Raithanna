package com.raithanna.config;

import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class DatabaseConfigurationTest {

    @Test
    void requiresAnExplicitDatabaseUrl() {
        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> new DatabaseConfiguration().dataSource(new MockEnvironment()));

        assertEquals("Configure DATABASE_URL or DB_URL before starting the backend.", exception.getMessage());
    }

    @Test
    void convertsNeonConnectionUriToJdbcSettings() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty(
                        "DATABASE_URL",
                        "postgresql://farmer%40example.com:pa%3Ass@ep-example.neon.tech:5432/raithanna?sslmode=require");

        HikariDataSource dataSource = (HikariDataSource) new DatabaseConfiguration().dataSource(environment);
        try {
            assertEquals(
                    "jdbc:postgresql://ep-example.neon.tech:5432/raithanna?sslmode=require",
                    dataSource.getJdbcUrl());
            assertEquals("farmer@example.com", dataSource.getUsername());
            assertEquals("pa:ss", dataSource.getPassword());
        } finally {
            dataSource.close();
        }
    }

    @Test
    void explicitDatabaseCredentialsOverrideCredentialsInNeonUri() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("DATABASE_URL", "postgresql://uri-user:uri-pass@ep-example.neon.tech/raithanna")
                .withProperty("DB_USERNAME", "app-user")
                .withProperty("DB_PASSWORD", "app-pass");

        HikariDataSource dataSource = (HikariDataSource) new DatabaseConfiguration().dataSource(environment);
        try {
            assertEquals("app-user", dataSource.getUsername());
            assertEquals("app-pass", dataSource.getPassword());
        } finally {
            dataSource.close();
        }
    }
}
