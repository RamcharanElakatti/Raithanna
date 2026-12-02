package com.raithanna.service;

import com.raithanna.dto.AdminDashboardStats;
import com.raithanna.dto.AdminVendorDetailsDto;
import com.raithanna.entity.*;
import com.raithanna.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private LandListingRepository landListingRepository;
    @Mock private BusinessListingRepository businessListingRepository;
    @Mock private SoilTestRequestRepository soilTestRequestRepository;
    @Mock private CropDiseaseRequestRepository cropDiseaseRequestRepository;
    @Mock private CropDiseaseReportRepository cropDiseaseReportRepository;
    @Mock private VendorServiceRepository vendorServiceRepository;
    @Mock private AgentRequestRepository agentRequestRepository;
    @Mock private AgentApplicationRepository agentApplicationRepository;
    @Mock private BuyerOrderRepository buyerOrderRepository;
    @Mock private MachineryRequestRepository machineryRequestRepository;
    @Mock private FarmVisitRequestRepository farmVisitRequestRepository;
    @Mock private LeaseApplicationRepository leaseApplicationRepository;
    @Mock private DailyUpdateRepository dailyUpdateRepository;
    @Mock private AdminSettingRepository adminSettingRepository;

    @InjectMocks
    private AdminService adminService;

    @Test
    void getDashboardStatsAggregatesRealRepositoryData() {
        LocalDateTime now = LocalDateTime.now();

        User farmer = new User();
        farmer.setId(1L);
        farmer.setFullName("Ram");
        farmer.setMobile("9000000001");
        farmer.setRole("Farmer");
        farmer.setStatus("Active");
        farmer.setCreatedAt(now.minusDays(2));

        User machineryVendor = new User();
        machineryVendor.setId(2L);
        machineryVendor.setFullName("Ravi");
        machineryVendor.setMobile("9000000002");
        machineryVendor.setRole("Vendor");
        machineryVendor.setVendorType("Machinery Rental");
        machineryVendor.setVendorApprovalStatus("Active");
        machineryVendor.setStatus("Active");
        machineryVendor.setCreatedAt(now.minusDays(1));

        User storageVendor = new User();
        storageVendor.setId(3L);
        storageVendor.setFullName("Sita");
        storageVendor.setMobile("9000000003");
        storageVendor.setRole("Vendor");
        storageVendor.setVendorType("Cold Storage");
        storageVendor.setVendorApprovalStatus("Pending");
        storageVendor.setStatus("Active");
        storageVendor.setCreatedAt(now);

        User agent = new User();
        agent.setId(4L);
        agent.setFullName("Abhi");
        agent.setMobile("9000000004");
        agent.setRole("Agent");
        agent.setStatus("Active");
        agent.setCreatedAt(now);

        BusinessListing cropListing = new BusinessListing();
        cropListing.setId("10");
        cropListing.setType("crops");
        cropListing.setTitle("Tomato");
        cropListing.setFarmerName("Ram");
        cropListing.setStatus("Available");
        cropListing.setCreatedAt(now.minusHours(5));

        BusinessListing storageListing = new BusinessListing();
        storageListing.setId("11");
        storageListing.setType("storageFacilities");
        storageListing.setTitle("Green Warehouse");
        storageListing.setFarmerName("Sita");
        storageListing.setStatus("Available");
        storageListing.setCreatedAt(now.minusHours(4));

        LandListing land = new LandListing();
        land.setId("20");
        land.setLandName("North Parcel");
        land.setOwnerName("Ram");
        land.setArea(5.0);
        land.setUnit("Acres");
        land.setCreatedAt(now.minusHours(3));

        VendorService service = new VendorService();
        service.setId("30");
        service.setTitle("Tractor Hire");
        service.setServiceType("MACHINERY");
        service.setVendorName("Ravi");
        service.setStatus("Active");
        service.setCreatedAt(now.minusHours(2));

        AgentRequest agentReq = new AgentRequest();
        agentReq.setId("40");
        agentReq.setCrop("Paddy");
        agentReq.setFarmerName("Ram");
        agentReq.setStatus("New");
        agentReq.setCreatedAt(now.minusHours(1));

        AgentApplication agentApp = new AgentApplication();
        agentApp.setId("50");
        agentApp.setStatus("Pending");

        CropDiseaseRequest diseaseReq = new CropDiseaseRequest();
        diseaseReq.setId("60");
        diseaseReq.setCrop("Chilli");
        diseaseReq.setFarmerName("Ram");
        diseaseReq.setStatus("Pending");
        diseaseReq.setCreatedAt(now.minusMinutes(30));

        CropDiseaseReport diseaseReport = new CropDiseaseReport();
        diseaseReport.setId("70");
        diseaseReport.setCrop("Chilli");
        diseaseReport.setExpertName("Dr. Ramesh");
        diseaseReport.setCreatedAt(now.minusMinutes(20));

        SoilTestRequest soilReq = new SoilTestRequest();
        soilReq.setId("80");
        soilReq.setCrop("Cotton");
        soilReq.setFarmerName("Ram");
        soilReq.setStatus("Pending");
        soilReq.setCreatedAt(now.minusMinutes(10));

        BuyerOrder buyerOrder = new BuyerOrder();
        buyerOrder.setId("90");
        buyerOrder.setCropName("Tomato");
        buyerOrder.setBuyerName("Vijay");
        buyerOrder.setStatus("Pending");
        buyerOrder.setCreatedAt(now.minusMinutes(5));

        MachineryRequest machineryReq = new MachineryRequest();
        machineryReq.setId("100");
        machineryReq.setStatus("Pending");

        FarmVisitRequest farmVisit = new FarmVisitRequest();
        farmVisit.setId("110");
        farmVisit.setCrop("Tomato");
        farmVisit.setVisitorName("Vijay");
        farmVisit.setStatus("Pending");
        farmVisit.setSubmittedAt(now.minusMinutes(2));

        LeaseApplication leaseApp = new LeaseApplication();
        leaseApp.setId("120");
        leaseApp.setStatus("Under Negotiation");

        DailyUpdate dailyUpdate = new DailyUpdate();
        dailyUpdate.setId(130L);
        dailyUpdate.setExpertName("Abhi");
        dailyUpdate.setCreatedAt(now.minusMinutes(1));

        when(userRepository.findAll()).thenReturn(List.of(farmer, machineryVendor, storageVendor, agent));
        when(businessListingRepository.findAll()).thenReturn(List.of(cropListing, storageListing));
        when(landListingRepository.findAll()).thenReturn(List.of(land));
        when(vendorServiceRepository.findAll()).thenReturn(List.of(service));
        when(agentRequestRepository.findAll()).thenReturn(List.of(agentReq));
        when(agentApplicationRepository.findAll()).thenReturn(List.of(agentApp));
        when(cropDiseaseRequestRepository.findAll()).thenReturn(List.of(diseaseReq));
        when(cropDiseaseReportRepository.findAll()).thenReturn(List.of(diseaseReport));
        when(soilTestRequestRepository.findAll()).thenReturn(List.of(soilReq));
        when(buyerOrderRepository.findAll()).thenReturn(List.of(buyerOrder));
        when(machineryRequestRepository.findAll()).thenReturn(List.of(machineryReq));
        when(farmVisitRequestRepository.findAll()).thenReturn(List.of(farmVisit));
        when(leaseApplicationRepository.findAll()).thenReturn(List.of(leaseApp));
        when(dailyUpdateRepository.findAll()).thenReturn(List.of(dailyUpdate));

        AdminDashboardStats stats = adminService.getDashboardStats();

        assertEquals(4, stats.getTotalUsers());
        assertEquals(1, stats.getTotalFarmers());
        assertEquals(2, stats.getTotalVendors());
        assertEquals(1, stats.getTotalAgents());
        assertEquals(1, stats.getServiceProviders());
        assertEquals(2, stats.getStorageProviders()); // 1 storage vendor + 1 storage listing
        assertEquals(3, stats.getVerifiedUsers());    // farmer + active machinery vendor + agent
        assertEquals(1, stats.getTotalCropListings());
        assertEquals(6, stats.getPendingRequests());  // agentReq + soilReq + diseaseReq + machineryReq + farmVisit + agentApp
        assertEquals(6, stats.getActiveDeals());      // 2 listings + 1 service + 1 land + 1 active order + 1 under-negotiation lease
        assertEquals(7, stats.getTotalEnquiries());   // agentReq + soilReq + diseaseReq + machineryReq + farmVisit + buyerOrder + leaseApp

        Map<String, Long> dist = stats.getUserDistribution();
        assertEquals(1L, dist.get("farmers"));
        assertEquals(1L, dist.get("serviceProviders"));
        assertEquals(1L, dist.get("storageProviders"));
        assertEquals(1L, dist.get("others"));
        assertEquals(4L, dist.get("total"));

        assertEquals(12, stats.getMonthlyGrowth().size());
        assertEquals(8, stats.getRecentActivities().size());
        assertEquals(7, stats.getPendingApprovals().size());
    }

    @Test
    void getVendorDetailsFiltersStrictlyByVendorIdAndExcludesOtherVendors() {
        User vendor3 = new User();
        vendor3.setId(3L);
        vendor3.setFullName("Vijay");
        vendor3.setMobile("9666666666");
        vendor3.setRole("Vendor");
        vendor3.setVendorType("Produce Buyer");
        vendor3.setStatus("Active");

        VendorService serviceOf3 = new VendorService();
        serviceOf3.setId("srv-3");
        serviceOf3.setVendorId("3");
        serviceOf3.setVendorPhone("9666666666");
        serviceOf3.setTitle("Vijay Service");
        serviceOf3.setServiceType("BUYER");

        VendorService serviceOf13 = new VendorService();
        serviceOf13.setId("srv-13");
        serviceOf13.setVendorId("13"); // shares substring "3" with id=3
        serviceOf13.setVendorPhone("9555555555");
        serviceOf13.setTitle("Other Vendor Service");
        serviceOf13.setServiceType("MACHINERY");

        BusinessListing listingOf3 = new BusinessListing();
        listingOf3.setId("lst-3");
        listingOf3.setType("crops");
        listingOf3.setFarmerId("3");
        listingOf3.setFarmerPhone("9666666666");
        listingOf3.setTitle("Vijay Crop Offer");

        BusinessListing listingOf13 = new BusinessListing();
        listingOf13.setId("lst-13");
        listingOf13.setType("storageFacilities");
        listingOf13.setFarmerId("13");
        listingOf13.setFarmerPhone("9555555555");
        listingOf13.setTitle("Other Storage");

        BuyerOrder orderPlacedBy3 = new BuyerOrder();
        orderPlacedBy3.setId("ord-3-buy");
        orderPlacedBy3.setBuyerPhone("9666666666");
        orderPlacedBy3.setListingId("ext-99");
        orderPlacedBy3.setCropName("Banana");

        BuyerOrder bookingOnService3 = new BuyerOrder();
        bookingOnService3.setId("ord-on-3");
        bookingOnService3.setBuyerPhone("9000000001");
        bookingOnService3.setListingId("srv-3");
        bookingOnService3.setCropName("Vijay Service");

        BuyerOrder orderOf13 = new BuyerOrder();
        orderOf13.setId("ord-other");
        orderOf13.setBuyerPhone("9555555555");
        orderOf13.setListingId("srv-13");
        orderOf13.setCropName("Tractor");

        CropDiseaseReport emptyExpertReport = new CropDiseaseReport();
        emptyExpertReport.setId("rep-empty");
        emptyExpertReport.setExpertId("");
        emptyExpertReport.setExpertPhone("");
        emptyExpertReport.setCrop("Banana");

        CropDiseaseReport reportOf3 = new CropDiseaseReport();
        reportOf3.setId("rep-3");
        reportOf3.setExpertId("3");
        reportOf3.setCrop("Chilli");

        when(userRepository.findById(3L)).thenReturn(Optional.of(vendor3));
        when(vendorServiceRepository.findAll()).thenReturn(List.of(serviceOf3, serviceOf13));
        when(businessListingRepository.findAll()).thenReturn(List.of(listingOf3, listingOf13));
        when(landListingRepository.findAll()).thenReturn(List.of());
        when(buyerOrderRepository.findAll()).thenReturn(List.of(orderPlacedBy3, bookingOnService3, orderOf13));
        when(cropDiseaseReportRepository.findAll()).thenReturn(List.of(emptyExpertReport, reportOf3));

        AdminVendorDetailsDto details = adminService.getVendorDetails(3L);

        assertEquals(3L, details.getVendor().getId());
        assertEquals(1, details.getServices().size());
        assertEquals("srv-3", details.getServices().get(0).getId());
        assertEquals(1, details.getListings().size());
        assertEquals("lst-3", details.getListings().get(0).getId());
        assertEquals(2, details.getOrders().size());
        assertTrue(details.getOrders().stream().noneMatch(o -> "ord-other".equals(o.getId())));
        assertEquals(1, details.getDiseaseReports().size());
        assertEquals("rep-3", details.getDiseaseReports().get(0).getId());
    }
}
