package com.raithanna.repository;

import com.raithanna.entity.SoilTestReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SoilTestReportRepository extends JpaRepository<SoilTestReport, String> {
    List<SoilTestReport> findAllByOrderByCreatedAtDesc();
}
