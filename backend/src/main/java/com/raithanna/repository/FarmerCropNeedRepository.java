package com.raithanna.repository;

import com.raithanna.entity.FarmerCropNeed;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FarmerCropNeedRepository extends JpaRepository<FarmerCropNeed, String> {
    List<FarmerCropNeed> findByFarmerId(String farmerId);
    List<FarmerCropNeed> findByFarmerIdOrderByCreatedAtDesc(String farmerId);
    List<FarmerCropNeed> findByFarmerMobileOrderByCreatedAtDesc(String farmerMobile);
    List<FarmerCropNeed> findAllByOrderByCreatedAtDesc();
    Optional<FarmerCropNeed> findByAgentRequestId(String agentRequestId);

    @Query("SELECT f FROM FarmerCropNeed f WHERE (f.farmerId = :userId) OR (:mobile IS NOT NULL AND :mobile <> '' AND f.farmerMobile = :mobile) ORDER BY f.createdAt DESC")
    List<FarmerCropNeed> findByUserIdOrMobile(@Param("userId") String userId, @Param("mobile") String mobile);
}
