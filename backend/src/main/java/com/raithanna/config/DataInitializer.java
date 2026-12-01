package com.raithanna.config;

import com.raithanna.entity.AgentRequest;
import com.raithanna.entity.FarmerCropNeed;
import com.raithanna.repository.AgentRequestRepository;
import com.raithanna.repository.FarmerCropNeedRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.*;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    @Autowired
    private AgentRequestRepository agentRequestRepository;

    @Autowired
    private FarmerCropNeedRepository farmerCropNeedRepository;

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
        if (agentRequestRepository.count() == 0) {
            List<FarmerCropNeed> cropNeeds = farmerCropNeedRepository.findAll();
            for (FarmerCropNeed need : cropNeeds) {
                need.postLoad();
                AgentRequest request = new AgentRequest();
                String reqId = need.getAgentRequestId();
                if (reqId == null || reqId.isBlank()) {
                    reqId = "REQ-" + String.valueOf(System.currentTimeMillis()).substring(8) + "-" + need.getId();
                }
                request.setId(reqId);
                request.setFarmerCropNeedId(need.getId());
                request.setFarmerId(need.getFarmerId());
                request.setFarmerName(need.getFarmerName() != null ? need.getFarmerName() : "Farmer");
                request.setFarmerPhone(need.getFarmerMobile() != null ? need.getFarmerMobile() : "Pending");
                request.setCrop(need.getCrop());
                request.setLandArea(need.getLandSize() != null ? need.getLandSize() : "Not specified");
                request.setLocation("Peddapuram, East Godavari");
                request.setStatus("New");
                if ("Apple".equalsIgnoreCase(need.getCrop()) || "Orange".equalsIgnoreCase(need.getCrop())) {
                    request.setAssignedAgent("4"); // Assigned to Agent User 8437
                } else if ("Banana".equalsIgnoreCase(need.getCrop())) {
                    request.setAssignedAgent("3"); // Assigned to Agent User 8863
                } else {
                    request.setAssignedAgent("8"); // Assigned to Agent User 7263
                }
                request.setRequestedDate("Today");
                request.setDuration("1 day");
                request.setBudget("Pending");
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
            }
            logger.info("Synchronized real farmer requests into agent_requests.");
        }

        // Ensure requests are properly assigned to respective agents in MySQL
        List<AgentRequest> allReqs = agentRequestRepository.findAll();
        for (AgentRequest r : allReqs) {
            boolean changed = false;
            if ("Apple".equalsIgnoreCase(r.getCrop()) || "Orange".equalsIgnoreCase(r.getCrop())) {
                if (!"4".equals(r.getAssignedAgent())) {
                    r.setAssignedAgent("4"); // User 8437
                    changed = true;
                }
            } else if ("Banana".equalsIgnoreCase(r.getCrop())) {
                if (!"3".equals(r.getAssignedAgent())) {
                    r.setAssignedAgent("3"); // User 8863
                    changed = true;
                }
            } else if ("Avocado".equalsIgnoreCase(r.getCrop()) || "Mango".equalsIgnoreCase(r.getCrop())) {
                if (!"8".equals(r.getAssignedAgent())) {
                    r.setAssignedAgent("8"); // User 7263
                    changed = true;
                }
            }
            if (changed) {
                r.prePersist();
                agentRequestRepository.save(r);
            }
        }
        logger.info("Validated and updated agent assignments for all farmer requests.");
    }
}
