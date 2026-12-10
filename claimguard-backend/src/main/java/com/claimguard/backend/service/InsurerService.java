package com.claimguard.backend.service;

import com.claimguard.backend.dto.InsurerRequest;
import com.claimguard.backend.dto.InsurerResponse;
import com.claimguard.backend.entity.Clinic;
import com.claimguard.backend.entity.DenialRule;
import com.claimguard.backend.entity.Insurer;
import com.claimguard.backend.exception.ResourceNotFoundException;
import com.claimguard.backend.repository.ClaimRepository;
import com.claimguard.backend.repository.ClinicRepository;
import com.claimguard.backend.repository.DenialRuleRepository;
import com.claimguard.backend.repository.InsurerRepository;
import com.claimguard.backend.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InsurerService {

    private final InsurerRepository insurerRepository;
    private final ClaimRepository claimRepository;
    private final ClinicRepository clinicRepository;
    private final DenialRuleRepository denialRuleRepository;
    private final CurrentUserProvider currentUserProvider;
    private final ObjectMapper objectMapper;

    public List<InsurerResponse> getAllInsurers() {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        return insurerRepository.findByClinicId(clinicId).stream().map(this::toResponse).toList();
    }

    public InsurerResponse createInsurer(InsurerRequest request) {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        String name = request.getName().trim();
        if (insurerRepository.existsByClinicIdAndNameIgnoreCase(clinicId, name)) {
            throw new IllegalArgumentException("An insurer with this name already exists");
        }

        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new ResourceNotFoundException("Clinic not found"));

        Insurer insurer = Insurer.builder()
                .clinic(clinic)
                .name(name)
                .rulesNotes(request.getRulesNotes())
                .build();
        return toResponse(insurerRepository.save(insurer));
    }

    public InsurerResponse updateInsurer(Long id, InsurerRequest request) {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        Insurer insurer = getInsurerScoped(id, clinicId);
        String name = request.getName().trim();
        if (!insurer.getName().equalsIgnoreCase(name)
                && insurerRepository.existsByClinicIdAndNameIgnoreCase(clinicId, name)) {
            throw new IllegalArgumentException("An insurer with this name already exists");
        }
        String previousName = insurer.getName();
        insurer.setName(name);
        if (!previousName.equals(name)) {
            rewriteRuleInsurerName(clinicId, previousName, name);
        }
        insurer.setRulesNotes(request.getRulesNotes());
        return toResponse(insurerRepository.save(insurer));
    }

    public void deleteInsurer(Long id) {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        Insurer insurer = getInsurerScoped(id, clinicId);
        if (claimRepository.existsByInsurerId(id)) {
            throw new IllegalArgumentException(
                    "Cannot delete this insurer — claims are already filed against it.");
        }
        insurerRepository.delete(insurer);
    }

    private Insurer getInsurerScoped(Long id, Long clinicId) {
        Insurer insurer = insurerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insurer not found with id: " + id));
        if (insurer.getClinic() == null || !insurer.getClinic().getId().equals(clinicId)) {
            throw new ResourceNotFoundException("Insurer not found with id: " + id);
        }
        return insurer;
    }

    private void rewriteRuleInsurerName(Long clinicId, String previousName, String newName) {
        List<DenialRule> changed = new ArrayList<>();
        for (DenialRule rule : denialRuleRepository.findByClinicId(clinicId)) {
            if (rule.getConditionLogic() == null) {
                continue;
            }
            try {
                JsonNode condition = objectMapper.readTree(rule.getConditionLogic());
                if (!(condition instanceof ObjectNode object)
                        || !object.hasNonNull("insurerName")
                        || !previousName.equalsIgnoreCase(object.get("insurerName").asText())) {
                    continue;
                }
                object.put("insurerName", newName);
                rule.setConditionLogic(objectMapper.writeValueAsString(object));
                changed.add(rule);
            } catch (Exception ex) {
                // Leave a rule with unreadable JSON untouched.
            }
        }
        if (!changed.isEmpty()) {
            denialRuleRepository.saveAll(changed);
        }
    }

    private InsurerResponse toResponse(Insurer insurer) {
        return InsurerResponse.builder()
                .id(insurer.getId())
                .name(insurer.getName())
                .rulesNotes(insurer.getRulesNotes())
                .build();
    }
}
