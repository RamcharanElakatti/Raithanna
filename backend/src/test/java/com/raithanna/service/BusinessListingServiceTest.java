package com.raithanna.service;

import com.raithanna.entity.BusinessListing;
import com.raithanna.repository.BusinessListingRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BusinessListingServiceTest {

    @Mock
    private BusinessListingRepository businessListingRepository;

    @InjectMocks
    private BusinessListingService businessListingService;

    @Test
    void preservesInventoryItemTypeAndStorageFieldsOnCreate() {
        BusinessListing inventory = new BusinessListing();
        inventory.setType("Tractor");
        inventory.setName("Mahindra 575 DI");
        inventory.setDuration("5");
        inventory.setFarmerId("1");
        inventory.setFarmerPhone("9642417265");

        when(businessListingRepository.save(any(BusinessListing.class))).thenAnswer(inv -> inv.getArgument(0));

        BusinessListing savedInventory = businessListingService.createListing("inventory", inventory);
        assertThat(savedInventory.getType()).isEqualTo("inventory");
        assertThat(savedInventory.getItemType()).isEqualTo("Tractor");
        assertThat(savedInventory.getDuration()).isEqualTo("5");

        BusinessListing storage = new BusinessListing();
        storage.setFacilityName("Green Cold Hub");
        storage.setStorageType("Cold Storage (0-4°C)");
        storage.setTotalCapacity("100");
        storage.setAvailableCapacity("60");
        storage.setCapacityUnit("Metric Tons");
        storage.setRentalPrice("500");

        BusinessListing savedStorage = businessListingService.createListing("storageFacilities", storage);
        assertThat(savedStorage.getType()).isEqualTo("storageFacilities");
        assertThat(savedStorage.getFacilityName()).isEqualTo("Green Cold Hub");
        assertThat(savedStorage.getStorageType()).isEqualTo("Cold Storage (0-4°C)");
        assertThat(savedStorage.getRentalPrice()).isEqualTo("500");
    }

    @Test
    void fetchesFarmerListingsAcrossNormalizedPhoneFormat() {
        BusinessListing crop = new BusinessListing();
        crop.setId("crops-1");
        crop.setType("crops");
        crop.setFarmerId("1");
        crop.setFarmerPhone("+91 9642417265");

        when(businessListingRepository.findByTypeOrderByCreatedAtDesc("crops")).thenReturn(List.of(crop));

        assertThat(businessListingService.getListingsByFarmer("crops", "", "9642417265")).hasSize(1);
        assertThat(businessListingService.getListingsByFarmer("crops", "1", "")).hasSize(1);
        assertThat(businessListingService.getListingsByFarmer("crops", "", "")).isEmpty();
    }
}
