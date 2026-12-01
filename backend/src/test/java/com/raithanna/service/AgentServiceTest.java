package com.raithanna.service;

import com.raithanna.entity.AgentRequest;
import com.raithanna.entity.FarmerCropNeed;
import com.raithanna.repository.AgentRequestRepository;
import com.raithanna.repository.FarmerCropNeedRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AgentServiceTest {

    @Mock
    private AgentRequestRepository agentRequestRepository;

    @Mock
    private FarmerCropNeedRepository farmerCropNeedRepository;

    @InjectMocks
    private AgentService agentService;

    @Test
    void mapsRequirementProgressToFarmerCropNeedKeys() {
        AgentRequest request = new AgentRequest();
        request.setId("request-1");
        request.setFarmerCropNeedId("need-1");
        request.setNeedKeysByRequirement(Map.of("Soil Testing", "soilTest"));

        FarmerCropNeed cropNeed = new FarmerCropNeed();
        cropNeed.setId("need-1");

        when(agentRequestRepository.findById("request-1")).thenReturn(Optional.of(request));
        when(agentRequestRepository.save(any(AgentRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(farmerCropNeedRepository.findById("need-1")).thenReturn(Optional.of(cropNeed));
        when(farmerCropNeedRepository.save(any(FarmerCropNeed.class))).thenAnswer(invocation -> invocation.getArgument(0));

        agentService.updateAgentRequestProgress(
                "request-1",
                "{\"agentNotified\":true,\"needStatuses\":{\"Soil Testing\":true},\"completed\":false}");

        assertEquals(Boolean.TRUE, request.getProgress().get("needStatuses") instanceof Map<?, ?> statuses
                ? statuses.get("Soil Testing")
                : null);
        assertEquals(Boolean.TRUE, cropNeed.getProgress().get("needStatuses") instanceof Map<?, ?> statuses
                ? statuses.get("soilTest")
                : null);
    }

    @Test
    void savesMachineAndSupplyItemsInAgentRequest() {
        AgentRequest request = new AgentRequest();
        request.setId("request-items");

        AgentRequest updates = new AgentRequest();
        updates.setSupplyItems(Map.of(
                "Seeds", List.of(Map.of("name", "Paddy", "cost", "1200"))));
        updates.setMachineItems(List.of(Map.of("name", "Tractor", "cost", "5000")));

        when(agentRequestRepository.findById("request-items")).thenReturn(Optional.of(request));
        when(agentRequestRepository.save(any(AgentRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        agentService.updateAgentRequest("request-items", updates);

        request.prePersist();
        request.setMachineItems(null);
        request.setSupplyItems(null);
        request.postLoad();

        assertEquals(List.of(Map.of("name", "Tractor", "cost", "5000")), request.getMachineItems());
        assertEquals(Map.of("Seeds", List.of(Map.of("name", "Paddy", "cost", "1200"))), request.getSupplyItems());
    }

    @Test
    void findsCropNeedByAgentRequestIdWhenDirectLinkIsMissing() {
        AgentRequest request = new AgentRequest();
        request.setId("request-2");
        request.setNeedKeysByRequirement(Map.of("Water Testing", "waterTesting"));

        FarmerCropNeed cropNeed = new FarmerCropNeed();
        cropNeed.setId("need-2");
        cropNeed.setAgentRequestId("request-2");

        when(agentRequestRepository.findById("request-2")).thenReturn(Optional.of(request));
        when(agentRequestRepository.save(any(AgentRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(farmerCropNeedRepository.findByAgentRequestId("request-2")).thenReturn(Optional.of(cropNeed));
        when(farmerCropNeedRepository.save(any(FarmerCropNeed.class))).thenAnswer(invocation -> invocation.getArgument(0));

        agentService.updateAgentRequestProgress(
                "request-2",
                "{\"needStatuses\":{\"Water Testing\":true}}");

        assertEquals(Boolean.TRUE, cropNeed.getProgress().get("needStatuses") instanceof Map<?, ?> statuses
                ? statuses.get("waterTesting")
                : null);
    }

    @Test
    void mapsFarmerCropNeedProgressBackToRequirementLabels() {
        AgentRequest request = new AgentRequest();
        request.setId("request-3");
        request.setAssignedAgent("agent-1");

        FarmerCropNeed cropNeed = new FarmerCropNeed();
        cropNeed.setId("need-3");
        cropNeed.setAgentRequestId("request-3");
        cropNeed.setNeeds(Map.of("soilTest", "Yes"));
        cropNeed.setProgress(Map.of("needStatuses", Map.of("soilTest", true)));

        when(farmerCropNeedRepository.existsById("need-3")).thenReturn(true);
        when(farmerCropNeedRepository.findById("need-3")).thenReturn(Optional.of(cropNeed));
        when(farmerCropNeedRepository.save(any(FarmerCropNeed.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(agentRequestRepository.findById("request-3")).thenReturn(Optional.of(request));
        when(agentRequestRepository.save(any(AgentRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        agentService.createFarmerCropNeed(cropNeed);

        assertEquals(Boolean.TRUE, request.getProgress().get("needStatuses") instanceof Map<?, ?> statuses
                ? statuses.get("Soil Testing")
                : null);
    }
}
