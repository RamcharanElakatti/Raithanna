package com.raithanna.config;

import org.springframework.boot.jdbc.DataSourceBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

import javax.sql.DataSource;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

@Configuration
public class DatabaseConfiguration {

    @Bean
    public DataSource dataSource(Environment environment) {
        String jdbcUrl = environment.getProperty("DB_URL");
        String username = firstNonBlank(
                environment.getProperty("DB_USERNAME"),
                environment.getProperty("PGUSER"));
        String password = firstNonBlank(
                environment.getProperty("DB_PASSWORD"),
                environment.getProperty("PGPASSWORD"));

        if (jdbcUrl == null || jdbcUrl.isBlank()) {
            String databaseUrl = environment.getProperty("DATABASE_URL");
            if (databaseUrl != null && !databaseUrl.isBlank()) {
                ConnectionSettings settings = parseNeonUrl(databaseUrl);
                jdbcUrl = settings.jdbcUrl();
                username = firstNonBlank(username, settings.username());
                password = firstNonBlank(password, settings.password());
            }
        }

        if (jdbcUrl == null || jdbcUrl.isBlank()) {
            throw new IllegalStateException("Configure DATABASE_URL or DB_URL before starting the backend.");
        }

        return DataSourceBuilder.create()
                .driverClassName("org.postgresql.Driver")
                .url(jdbcUrl)
                .username(username)
                .password(password)
                .build();
    }

    private ConnectionSettings parseNeonUrl(String databaseUrl) {
        String value = databaseUrl.trim();
        if ((value.startsWith("\"") && value.endsWith("\"")) ||
                (value.startsWith("'") && value.endsWith("'"))) {
            value = value.substring(1, value.length() - 1);
        }

        URI uri = URI.create(value);
        if (!"postgresql".equalsIgnoreCase(uri.getScheme()) &&
                !"postgres".equalsIgnoreCase(uri.getScheme())) {
            throw new IllegalArgumentException("DATABASE_URL must use the PostgreSQL protocol.");
        }

        String authority = uri.getRawAuthority();
        if (authority == null || authority.isBlank()) {
            throw new IllegalArgumentException("DATABASE_URL must include a database host.");
        }

        String username = null;
        String password = null;
        int userInfoEnd = authority.lastIndexOf('@');
        if (userInfoEnd >= 0) {
            String userInfo = authority.substring(0, userInfoEnd);
            authority = authority.substring(userInfoEnd + 1);
            int passwordSeparator = userInfo.indexOf(':');
            username = decodeUriComponent(passwordSeparator >= 0
                    ? userInfo.substring(0, passwordSeparator)
                    : userInfo);
            if (passwordSeparator >= 0) {
                password = decodeUriComponent(userInfo.substring(passwordSeparator + 1));
            }
        }

        StringBuilder jdbcUrl = new StringBuilder("jdbc:postgresql://")
                .append(authority)
                .append(uri.getRawPath() == null ? "" : uri.getRawPath());
        if (uri.getRawQuery() != null && !uri.getRawQuery().isBlank()) {
            jdbcUrl.append('?').append(uri.getRawQuery());
        }

        return new ConnectionSettings(jdbcUrl.toString(), username, password);
    }

    private String decodeUriComponent(String value) {
        return URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8);
    }

    private String firstNonBlank(String preferred, String fallback) {
        return preferred == null || preferred.isBlank() ? fallback : preferred;
    }

    private record ConnectionSettings(String jdbcUrl, String username, String password) {}
}
