package com.raithanna.repository;

import com.raithanna.entity.LandListing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LandListingRepository extends JpaRepository<LandListing, String> {
    List<LandListing> findAllByOrderByCreatedAtDesc();
    List<LandListing> findByOwnerId(String ownerId);
    List<LandListing> findByOwnerPhone(String ownerPhone);
    List<LandListing> findByAvailable(Boolean available);
    List<LandListing> findByAvailableOrderByCreatedAtDesc(Boolean available);

    @Query("SELECT l FROM LandListing l WHERE (:ownerId IS NOT NULL AND :ownerId != '' AND l.ownerId = :ownerId) OR (:ownerPhone IS NOT NULL AND :ownerPhone != '' AND l.ownerPhone = :ownerPhone) ORDER BY l.createdAt DESC")
    List<LandListing> findByOwnerIdOrOwnerPhoneOrderByCreatedAtDesc(@Param("ownerId") String ownerId, @Param("ownerPhone") String ownerPhone);
}
