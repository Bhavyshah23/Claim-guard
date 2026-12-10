package com.claimguard.backend.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

// Clinic scoping replaces the old global unique index on code. Hibernate
// ddl-auto=update adds the new (clinic_id, code) index and leaves the old one,
// which would block a second clinic from using the same ICD or CPT code.
@Component
@Order(0)
@RequiredArgsConstructor
@Slf4j
public class CatalogUniqueIndexFix implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        dropSingleColumnUnique("diagnosis_code", "code");
        dropSingleColumnUnique("procedure_code", "code");
    }

    private void dropSingleColumnUnique(String table, String column) {
        List<String> indexes = jdbcTemplate.query("""
                SELECT INDEX_NAME
                FROM information_schema.STATISTICS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME = ?
                  AND NON_UNIQUE = 0
                  AND INDEX_NAME <> 'PRIMARY'
                GROUP BY INDEX_NAME
                HAVING COUNT(*) = 1
                   AND SUM(CASE WHEN COLUMN_NAME = ? THEN 1 ELSE 0 END) = 1
                """, (rs, rowNum) -> rs.getString(1), table, column);

        for (String index : indexes) {
            if (!index.matches("[A-Za-z0-9_]+")) {
                continue;
            }
            jdbcTemplate.execute("ALTER TABLE " + table + " DROP INDEX " + index);
            log.info("Dropped single-column unique index {} on {}", index, table);
        }
    }
}
