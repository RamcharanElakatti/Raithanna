package com.raithanna.repository;

import com.raithanna.entity.LandListing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LandListingRepository extends JpaRepository<LandListing, String> {
    List<LandListing> findByOwnerId(String ownerId);
    List<LandListing> findByOwnerPhone(String ownerPhone);
    List<LandListing> findByAvailable(Boolean available);
}
