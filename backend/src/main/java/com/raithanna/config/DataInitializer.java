package com.raithanna.config;

import com.raithanna.entity.AgentRequest;
import com.raithanna.entity.FarmerCropNeed;
import com.raithanna.entity.User;
import com.raithanna.repository.AgentRequestRepository;
import com.raithanna.repository.FarmerCropNeedRepository;
import com.raithanna.repository.UserRepository;
import com.raithanna.service.AgentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.*;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    @Autowired
    private AgentRequestRepository agentRequestRepository;

    @Autowired
    private FarmerCropNeedRepository farmerCropNeedRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AgentService agentService;

    private static final Map<String, String> REQUIREMENT_LABELS = Map.ofEntries(
            Map.entry("soilTest", "Soil Testing"),
            Map.entry("waterTesting", "Water Treatment"),
            Map.entry("funding", "Funding"),
            Map.entry("fencing", "Fencing"),
            Map.entry("machines", "Farm Machines"),
            Map.entry("training", "Farming Training"),
            Map.entry("manpower", "Manpower"),
            Map.entry("seeds", "Seeds"),
            Map.entry("pesticides", "Pesticides"),
            Map.entry("feeding", "Feeding Support"),
            Map.entry("support", "Other Farming Support"),
            Map.entry("insurance", "Insurance"),
            Map.entry("production", "Production Support"),
            Map.entry("marketing", "Marketing Support"),
            Map.entry("exporting", "Exporting Support"),
            Map.entry("storage", "Storage")
    );

    @Override
    public void run(String... args) throws Exception {
        List<FarmerCropNeed> cropNeeds = farmerCropNeedRepository.findAll();
        Set<String> existingReqIds = new HashSet<>();
        Set<String> existingNeedIds = new HashSet<>();
        for (AgentRequest existingReq : agentRequestRepository.findAll()) {
            existingReqIds.add(existingReq.getId());
            if (StringUtils.hasText(existingReq.getFarmerCropNeedId())) {
                existingNeedIds.add(existingReq.getFarmerCropNeedId());
            }
        }

        for (FarmerCropNeed need : cropNeeds) {
            need.postLoad();
            String reqId = need.getAgentRequestId();
            if (reqId == null || reqId.isBlank()) {
                reqId = "REQ-" + need.getId();
            }
            if (existingReqIds.contains(reqId) || existingNeedIds.contains(need.getId())) {
                continue;
            }
            AgentRequest request = new AgentRequest();
            request.setId(reqId);
            request.setFarmerCropNeedId(need.getId());
            request.setFarmerId(need.getFarmerId());
            request.setFarmerName(StringUtils.hasText(need.getFarmerName()) ? need.getFarmerName() : "Farmer");
            request.setFarmerPhone(StringUtils.hasText(need.getFarmerMobile()) ? need.getFarmerMobile() : "");
            request.setCrop(need.getCrop());
            request.setLandArea(StringUtils.hasText(need.getLandSize()) ? need.getLandSize() : "");
            request.setLocation(resolveFarmerLocation(need));
            request.setStatus(StringUtils.hasText(need.getStatus()) ? need.getStatus() : "New");
            agentService.assignRespectiveAgent(request);
            request.setRequestedDate(need.getCreatedAt() != null ? need.getCreatedAt().toLocalDate().toString() : "");
            request.setCategory("Crop Support");

            List<String> requirements = new ArrayList<>();
            Map<String, Object> needKeys = new HashMap<>();
            if (need.getNeeds() != null) {
                for (Map.Entry<String, Object> entry : need.getNeeds().entrySet()) {
                    if ("Yes".equalsIgnoreCase(String.valueOf(entry.getValue()))) {
                        String label = REQUIREMENT_LABELS.getOrDefault(entry.getKey(), entry.getKey());
                        requirements.add(label);
                        needKeys.put(label, entry.getKey());
                    }
                }
            }
            if (requirements.isEmpty()) {
                requirements.add("General Support");
            }
            request.setRequirements(requirements);
            request.setNeedKeysByRequirement(needKeys);
            request.setProgress(need.getProgress() != null ? need.getProgress() : new HashMap<>());

            request.prePersist();
            agentRequestRepository.save(request);
            existingReqIds.add(reqId);
            existingNeedIds.add(need.getId());
        }

        // Normalize any orphaned assignedAgent values that do not correspond to an active Agent user in DB
        List<User> realAgents = userRepository.findByRole("Agent");
        Set<String> validAgentKeys = new HashSet<>();
        for (User agent : realAgents) {
            if (agent.getId() != null) validAgentKeys.add(String.valueOf(agent.getId()));
            if (StringUtils.hasText(agent.getMobile())) validAgentKeys.add(agent.getMobile());
            if (StringUtils.hasText(agent.getFullName())) validAgentKeys.add(agent.getFullName());
        }
        for (AgentRequest r : agentRequestRepository.findAll()) {
            if (StringUtils.hasText(r.getAssignedAgent()) && !validAgentKeys.contains(r.getAssignedAgent())) {
                r.setAssignedAgent(null);
                agentService.assignRespectiveAgent(r);
                r.prePersist();
                agentRequestRepository.save(r);
            }
        }
        logger.info("Synchronized farmer crop needs and verified agent assignments in MySQL.");
    }

    private String resolveFarmerLocation(FarmerCropNeed need) {
        User farmer = null;
        if (StringUtils.hasText(need.getFarmerId())) {
            try {
                farmer = userRepository.findById(Long.parseLong(need.getFarmerId())).orElse(null);
            } catch (NumberFormatException ignored) {}
        }
        if (farmer == null && StringUtils.hasText(need.getFarmerMobile())) {
            farmer = userRepository.findByMobile(need.getFarmerMobile()).orElse(null);
        }
        if (farmer == null) {
            return "";
        }
        List<String> parts = new ArrayList<>();
        if (StringUtils.hasText(farmer.getVillage())) parts.add(farmer.getVillage());
        if (StringUtils.hasText(farmer.getMandal())) parts.add(farmer.getMandal());
        if (StringUtils.hasText(farmer.getDistrict())) parts.add(farmer.getDistrict());
        if (StringUtils.hasText(farmer.getState())) parts.add(farmer.getState());
        return !parts.isEmpty() ? String.join(", ", parts) : (StringUtils.hasText(farmer.getAddress()) ? farmer.getAddress() : "");
    }
}
