package com.raithanna.repository;

import com.raithanna.entity.BusinessListing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BusinessListingRepository extends JpaRepository<BusinessListing, String> {
    List<BusinessListing> findByType(String type);
    List<BusinessListing> findByTypeAndStatus(String type, String status);
    List<BusinessListing> findByFarmerPhone(String farmerPhone);
    List<BusinessListing> findByTypeOrderByCreatedAtDesc(String type);
    List<BusinessListing> findByFarmerIdOrderByCreatedAtDesc(String farmerId);
    List<BusinessListing> findByFarmerPhoneOrderByCreatedAtDesc(String farmerPhone);
    List<BusinessListing> findByFarmerIdOrFarmerPhoneOrderByCreatedAtDesc(String farmerId, String farmerPhone);

    @Query("SELECT b FROM BusinessListing b WHERE (:type IS NULL OR :type = '' OR b.type = :type) AND ((:farmerId IS NOT NULL AND :farmerId != '' AND b.farmerId = :farmerId) OR (:phone IS NOT NULL AND :phone != '' AND b.farmerPhone = :phone)) ORDER BY b.createdAt DESC")
    List<BusinessListing> findByFarmerAndOptionalType(@Param("type") String type, @Param("farmerId") String farmerId, @Param("phone") String phone);
}
