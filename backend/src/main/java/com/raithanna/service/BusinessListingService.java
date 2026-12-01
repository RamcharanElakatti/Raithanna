package com.raithanna.service;

import com.raithanna.entity.BusinessListing;
import com.raithanna.exception.ResourceNotFoundException;
import com.raithanna.repository.BusinessListingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class BusinessListingService {

    @Autowired
    private BusinessListingRepository businessListingRepository;

    public List<BusinessListing> getListingsByType(String type) {
        if (type == null || type.isBlank()) {
            type = "crops";
        }
        return businessListingRepository.findByTypeOrderByCreatedAtDesc(type);
    }

    public List<BusinessListing> getListingsByFarmerPhone(String phone) {
        return businessListingRepository.findByFarmerPhone(phone);
    }

    public List<BusinessListing> getListingsByFarmer(String type, String farmerId, String phone) {
        String fid = (farmerId != null && !farmerId.isBlank()) ? farmerId.trim() : null;
        String fphone = (phone != null && !phone.isBlank()) ? phone.trim() : null;
        if (fid == null && fphone == null) {
            return List.of();
        }
        return businessListingRepository.findByFarmerAndOptionalType(
                (type != null && !type.isBlank()) ? type.trim() : null,
                fid,
                fphone
        );
    }

    public BusinessListing getListingById(String id) {
        return businessListingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Business listing not found with id: " + id));
    }

    public BusinessListing createListing(String type, BusinessListing listing) {
        if (type == null || type.isBlank()) {
            type = "crops";
        }
        listing.setType(type);

        if (listing.getId() == null || listing.getId().isBlank()) {
            listing.setId(type + "-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }

        // Ensure title, crop, and name are populated
        if (listing.getName() != null && !listing.getName().isBlank()) {
            if (listing.getTitle() == null || listing.getTitle().isBlank()) {
                listing.setTitle(listing.getName());
            }
            if (listing.getCrop() == null || listing.getCrop().isBlank()) {
                listing.setCrop(listing.getName());
            }
        }
        if (listing.getTitle() == null || listing.getTitle().isBlank()) {
            String fallback = listing.getCrop() != null && !listing.getCrop().isBlank()
                    ? listing.getCrop()
                    : (listing.getName() != null && !listing.getName().isBlank()
                    ? listing.getName()
                    : (listing.getCategory() != null && !listing.getCategory().isBlank()
                    ? listing.getCategory()
                    : "Produce Listing"));
            listing.setTitle(fallback);
        }
        if (listing.getCrop() == null || listing.getCrop().isBlank()) {
            listing.setCrop(listing.getTitle());
        }
        if (listing.getName() == null || listing.getName().isBlank()) {
            listing.setName(listing.getTitle());
        }

        // Ensure image fields are populated
        if (listing.getImageUrl() == null && listing.getImage() != null) {
            listing.setImageUrl(listing.getImage());
        }
        if (listing.getImage() == null && listing.getImageUrl() != null) {
            listing.setImage(listing.getImageUrl());
        }

        // Ensure unit fields
        if (listing.getUnit() == null && listing.getQuantityUnit() != null) {
            listing.setUnit(listing.getQuantityUnit());
        }
        if (listing.getQuantityUnit() == null && listing.getUnit() != null) {
            listing.setQuantityUnit(listing.getUnit());
        }

        // Ensure category / farmingType
        if (listing.getCategory() == null && listing.getFarmingType() != null) {
            listing.setCategory(listing.getFarmingType());
        }
        if (listing.getFarmingType() == null && listing.getCategory() != null) {
            listing.setFarmingType(listing.getCategory());
        }

        // Ensure variety / quality
        if (listing.getVariety() == null && listing.getQuality() != null) {
            listing.setVariety(listing.getQuality());
        }
        if (listing.getQuality() == null && listing.getVariety() != null) {
            listing.setQuality(listing.getVariety());
        }

        if (listing.getStatus() == null || listing.getStatus().isBlank()) {
            listing.setStatus("Active");
        }
        if (listing.getCreatedAt() == null) {
            listing.setCreatedAt(LocalDateTime.now());
        }
        listing.setUpdatedAt(LocalDateTime.now());

        return businessListingRepository.save(listing);
    }

    public List<BusinessListing> createMultipleListings(String type, List<BusinessListing> listings) {
        List<BusinessListing> savedList = new ArrayList<>();
        if (listings == null) return savedList;
        for (BusinessListing listing : listings) {
            savedList.add(createListing(type, listing));
        }
        return savedList;
    }

    public BusinessListing updateListing(String type, String id, BusinessListing updates) {
        BusinessListing existing = getListingById(id);

        if (updates.getTitle() != null) existing.setTitle(updates.getTitle());
        if (updates.getCrop() != null) existing.setCrop(updates.getCrop());
        if (updates.getName() != null) existing.setName(updates.getName());
        if (updates.getCompany() != null) existing.setCompany(updates.getCompany());
        if (updates.getBrand() != null) existing.setBrand(updates.getBrand());
        if (updates.getPriceBasis() != null) existing.setPriceBasis(updates.getPriceBasis());
        if (updates.getCategory() != null) existing.setCategory(updates.getCategory());
        if (updates.getFarmingType() != null) existing.setFarmingType(updates.getFarmingType());
        if (updates.getVariety() != null) existing.setVariety(updates.getVariety());
        if (updates.getQuality() != null) existing.setQuality(updates.getQuality());
        if (updates.getQuantity() != null) existing.setQuantity(updates.getQuantity());
        if (updates.getUnit() != null) existing.setUnit(updates.getUnit());
        if (updates.getQuantityUnit() != null) existing.setQuantityUnit(updates.getQuantityUnit());
        if (updates.getPrice() != null) existing.setPrice(updates.getPrice());
        if (updates.getPricePerUnit() != null) existing.setPricePerUnit(updates.getPricePerUnit());
        if (updates.getPriceUnit() != null) existing.setPriceUnit(updates.getPriceUnit());
        if (updates.getLandAcres() != null) existing.setLandAcres(updates.getLandAcres());
        if (updates.getListingType() != null) existing.setListingType(updates.getListingType());
        if (updates.getLocation() != null) existing.setLocation(updates.getLocation());
        if (updates.getFarmerName() != null) existing.setFarmerName(updates.getFarmerName());
        if (updates.getFarmerPhone() != null) existing.setFarmerPhone(updates.getFarmerPhone());
        if (updates.getStatus() != null) existing.setStatus(updates.getStatus());
        if (updates.getImageUrl() != null) existing.setImageUrl(updates.getImageUrl());
        if (updates.getImage() != null) existing.setImage(updates.getImage());
        if (updates.getDescription() != null) existing.setDescription(updates.getDescription());
        if (updates.getHarvestDate() != null) existing.setHarvestDate(updates.getHarvestDate());
        if (updates.getAdditionalDetailsJson() != null) existing.setAdditionalDetailsJson(updates.getAdditionalDetailsJson());

        existing.setUpdatedAt(LocalDateTime.now());
        return businessListingRepository.save(existing);
    }

    public void deleteListing(String type, String id) {
        BusinessListing existing = getListingById(id);
        businessListingRepository.delete(existing);
    }
}
