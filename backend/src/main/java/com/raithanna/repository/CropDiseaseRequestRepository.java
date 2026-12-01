package com.raithanna.repository;

import com.raithanna.entity.CropDiseaseRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CropDiseaseRequestRepository extends JpaRepository<CropDiseaseRequest, String> {

    @Query("SELECT r FROM CropDiseaseRequest r WHERE " +
           "r.farmerKey = :key OR " +
           "r.farmerPhone = :key OR " +
           "r.farmerId = :key OR " +
           "(r.farmerPhone IS NOT NULL AND :key = CONCAT('farmer-', r.farmerPhone)) OR " +
           "(r.farmerPhone IS NOT NULL AND r.farmerPhone = REPLACE(:key, 'farmer-', '')) OR " +
           "(r.farmerKey IS NOT NULL AND :key = CONCAT('farmer-', r.farmerKey)) " +
           "ORDER BY r.createdAt DESC")
    List<CropDiseaseRequest> findByFarmerIdentifier(@Param("key") String key);

    List<CropDiseaseRequest> findByFarmerKeyOrderByCreatedAtDesc(String farmerKey);
    List<CropDiseaseRequest> findByStatus(String status);
    List<CropDiseaseRequest> findAllByOrderByCreatedAtDesc();
}
