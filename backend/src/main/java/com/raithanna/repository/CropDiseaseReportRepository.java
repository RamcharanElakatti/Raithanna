package com.raithanna.repository;

import com.raithanna.entity.CropDiseaseReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CropDiseaseReportRepository extends JpaRepository<CropDiseaseReport, String> {

    List<CropDiseaseReport> findByRequestId(String requestId);
    Optional<CropDiseaseReport> findFirstByRequestIdOrderByCreatedAtDesc(String requestId);
    List<CropDiseaseReport> findByRequestIdIn(List<String> requestIds);

    @Query("SELECT r FROM CropDiseaseReport r WHERE " +
           "r.farmerKey = :key OR " +
           "r.farmerPhone = :key OR " +
           "(r.farmerPhone IS NOT NULL AND :key = CONCAT('farmer-', r.farmerPhone)) OR " +
           "(r.farmerPhone IS NOT NULL AND r.farmerPhone = REPLACE(:key, 'farmer-', '')) OR " +
           "(r.farmerKey IS NOT NULL AND :key = CONCAT('farmer-', r.farmerKey)) " +
           "ORDER BY r.createdAt DESC")
    List<CropDiseaseReport> findByFarmerIdentifier(@Param("key") String key);

    List<CropDiseaseReport> findAllByOrderByCreatedAtDesc();
}
