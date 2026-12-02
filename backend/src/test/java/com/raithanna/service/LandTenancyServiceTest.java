package com.raithanna.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.raithanna.entity.LandListing;
import com.raithanna.repository.LandListingRepository;
import com.raithanna.repository.LeaseApplicationRepository;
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
class LandTenancyServiceTest {

    @Mock
    private LandListingRepository landListingRepository;

    @Mock
    private LeaseApplicationRepository leaseApplicationRepository;

    @InjectMocks
    private LandTenancyService landTenancyService;

    @Test
    void mapsLandlordFormAliasesAndPopulatesLocation() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        String json = """
                {
                  "ownerId": "1",
                  "ownerName": "Ram",
                  "ownerPhone": "9642417265",
                  "surveyNumber": "42/A",
                  "landName": "Green Acres",
                  "area": 4.5,
                  "village": "Turkayamjal",
                  "mandal": "Hayathnagar",
                  "district": "Ranga Reddy",
                  "proposedRent": 25000,
                  "irrigation": "Borewell with Solar Pump",
                  "leaseDuration": "2 Years",
                  "paymentFrequency": "Annually in Advance",
                  "legalAuthority": "Sole Absolute Owner (Pattadar)",
                  "soilType": "Red Loamy Soil",
                  "soilFertility": "High Fertility - Organic Rich",
                  "roadAccess": "Tar / Panchayat Road Direct Access",
                  "leaseConditions": "Organic farming preferred",
                  "photo": "/uploads/farm.jpg",
                  "ownershipDocument": "PPB-12345"
                }
                """;

        LandListing parsed = mapper.readValue(json, LandListing.class);
        when(landListingRepository.save(any(LandListing.class))).thenAnswer(inv -> inv.getArgument(0));

        LandListing saved = landTenancyService.createLandListing(parsed);

        assertThat(saved.getSurveyNumber()).isEqualTo("42/A");
        assertThat(saved.getExpectedRent()).isEqualTo(25000.0);
        assertThat(saved.getProposedRent()).isEqualTo(25000.0);
        assertThat(saved.getWaterSource()).isEqualTo("Borewell with Solar Pump");
        assertThat(saved.getIrrigation()).isEqualTo("Borewell with Solar Pump");
        assertThat(saved.getImageUrl()).isEqualTo("/uploads/farm.jpg");
        assertThat(saved.getPhoto()).isEqualTo("/uploads/farm.jpg");
        assertThat(saved.getLeaseConditions()).isEqualTo("Organic farming preferred");
        assertThat(saved.getTerms()).isEqualTo("Organic farming preferred");
        assertThat(saved.getLocation()).isEqualTo("Turkayamjal, Hayathnagar, Ranga Reddy");
    }

    @Test
    void matchesOwnerLandsByOwnerIdOrNormalizedPhone() {
        LandListing listing = new LandListing();
        listing.setId("land-1");
        listing.setOwnerId("1");
        listing.setOwnerPhone("+91 9642417265");
        listing.setLandName("kn");

        when(landListingRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(listing));

        assertThat(landTenancyService.getOwnerLands("1", null)).hasSize(1);
        assertThat(landTenancyService.getOwnerLands("_", "9642417265")).hasSize(1);
        assertThat(landTenancyService.getOwnerLands("", "")).isEmpty();
    }
}
