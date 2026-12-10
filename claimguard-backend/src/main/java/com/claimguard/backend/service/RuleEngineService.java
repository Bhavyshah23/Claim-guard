package com.claimguard.backend.service;

import com.claimguard.backend.entity.*;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

// This is the heart of ClaimGuard: it reads DenialRule rows from the database
// (data-driven, not hardcoded) and checks whether a given claim violates them.
// Adding a new rule = inserting a new row, not writing new Java code.
@Service
@RequiredArgsConstructor
@Slf4j
public class RuleEngineService {

    private final ObjectMapper objectMapper;

    public List<ClaimRiskFlag> evaluate(Claim claim, List<DenialRule> activeRules) {
        List<ClaimRiskFlag> triggeredFlags = new ArrayList<>();

        for (DenialRule rule : activeRules) {
            boolean violated = checkRule(claim, rule);
            if (violated) {
                triggeredFlags.add(ClaimRiskFlag.builder()
                        .claim(claim)
                        .denialRule(rule)
                        .triggeredMessage(rule.getMessage())
                        .build());
            }
        }
        return triggeredFlags;
    }

    private boolean checkRule(Claim claim, DenialRule rule) {
        try {
            JsonNode condition = objectMapper.readTree(rule.getConditionLogic());

            return switch (rule.getConditionType()) {
                case MISSING_MODIFIER -> checkMissingModifier(claim, condition, rule);
                case INSURER_SPECIFIC -> checkInsurerSpecific(claim, condition, rule);
                case CODE_MISMATCH -> checkCodeMismatch(claim, condition);
                case MISSING_FIELD -> checkMissingField(claim, condition);
            };
        } catch (Exception ex) {
            log.warn("Failed to evaluate rule '{}': {}", rule.getRuleName(), ex.getMessage());
            return false;
        }
    }

    private boolean checkMissingModifier(Claim claim, JsonNode condition, DenialRule rule) {
        if (condition.get("procedureCode") == null || condition.get("requiredModifier") == null) {
            return false;
        }
        String targetCode = condition.get("procedureCode").asText();
        String requiredModifier = condition.get("requiredModifier").asText();
        if (requiresAnotherProcedure(condition, rule)) {
            boolean hasAnotherProcedure = claim.getClaimProcedureCodes().stream()
                    .anyMatch(cpc -> cpc.getProcedureCode() != null
                            && cpc.getProcedureCode().getCode() != null
                            && !targetCode.equalsIgnoreCase(cpc.getProcedureCode().getCode()));
            if (!hasAnotherProcedure) {
                return false;
            }
        }

        return claim.getClaimProcedureCodes().stream()
                .filter(cpc -> cpc.getProcedureCode() != null
                        && targetCode.equalsIgnoreCase(cpc.getProcedureCode().getCode()))
                .anyMatch(cpc -> cpc.getModifier() == null
                        || !cpc.getModifier().trim().equalsIgnoreCase(requiredModifier));
    }

    /**
     * An explicit JSON flag wins. Otherwise a rule that says "same-day" only applies
     * when the visit is billed with another procedure.
     */
    private boolean requiresAnotherProcedure(JsonNode condition, DenialRule rule) {
        JsonNode flag = condition.get("onlyWithOtherProcedure");
        if (flag != null && !flag.isNull()) {
            return flag.asBoolean(false);
        }
        String text = ((rule.getRuleName() == null ? "" : rule.getRuleName()) + " "
                + (rule.getMessage() == null ? "" : rule.getMessage())).toLowerCase();
        return text.contains("same-day") || text.contains("same day");
    }

    private boolean checkInsurerSpecific(Claim claim, JsonNode condition, DenialRule rule) {
        if (condition.get("insurerName") == null || claim.getInsurer() == null || claim.getInsurer().getName() == null) {
            return false;
        }
        String targetInsurer = condition.get("insurerName").asText();
        if (!claim.getInsurer().getName().equalsIgnoreCase(targetInsurer)) {
            return false;
        }
        return checkMissingModifier(claim, condition, rule);
    }

    private boolean checkCodeMismatch(Claim claim, JsonNode condition) {
        String diagnosisCode = condition.get("diagnosisCode").asText();
        String incompatibleProcedureCode = condition.get("incompatibleProcedureCode").asText();

        boolean hasDiagnosis = claim.getClaimDiagnosisCodes().stream()
                .anyMatch(cdc -> cdc.getDiagnosisCode().getCode().equals(diagnosisCode));
        boolean hasProcedure = claim.getClaimProcedureCodes().stream()
                .anyMatch(cpc -> cpc.getProcedureCode().getCode().equals(incompatibleProcedureCode));

        return hasDiagnosis && hasProcedure;
    }

    private boolean checkMissingField(Claim claim, JsonNode condition) {
        if (condition.hasNonNull("insurerName")) {
            String targetInsurer = condition.get("insurerName").asText();
            if (claim.getInsurer() == null
                    || !claim.getInsurer().getName().equalsIgnoreCase(targetInsurer)) {
                return false;
            }
        }

        String field = condition.get("field").asText();

        if ("doctorConfirmation".equals(field)) {
            // Every assigned doctor has to confirm. One signature does not clear the others.
            return claim.getClaimDoctors().isEmpty()
                    || claim.getClaimDoctors().stream()
                            .anyMatch(doctor -> !Boolean.TRUE.equals(doctor.getConfirmed()));
        }
        if ("preAuthNumber".equals(field)) {
            return claim.getPreAuthNumber() == null || claim.getPreAuthNumber().isBlank();
        }
        return false;
    }
}