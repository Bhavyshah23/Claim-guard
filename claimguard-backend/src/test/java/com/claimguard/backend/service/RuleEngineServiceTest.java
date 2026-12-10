package com.claimguard.backend.service;

import com.claimguard.backend.entity.Claim;
import com.claimguard.backend.entity.ClaimDiagnosisCode;
import com.claimguard.backend.entity.ClaimDoctor;
import com.claimguard.backend.entity.ClaimProcedureCode;
import com.claimguard.backend.entity.DenialRule;
import com.claimguard.backend.entity.DiagnosisCode;
import com.claimguard.backend.entity.Insurer;
import com.claimguard.backend.entity.ProcedureCode;
import com.claimguard.backend.entity.Role;
import com.claimguard.backend.entity.RuleConditionType;
import com.claimguard.backend.entity.RuleSeverity;
import com.claimguard.backend.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RuleEngineServiceTest {

    private RuleEngineService engine;

    @BeforeEach
    void setUp() {
        engine = new RuleEngineService(new ObjectMapper());
    }

    @Test
    void doctorConfirmationStaysOpenUntilEveryDoctorConfirms() {
        DenialRule rule = missingField("{\"field\":\"doctorConfirmation\"}");
        Claim claim = claim("Aetna", "PA-1");
        claim.getClaimDoctors().add(doctor(claim, true));
        claim.getClaimDoctors().add(doctor(claim, false));

        assertEquals(1, engine.evaluate(claim, java.util.List.of(rule)).size());
    }

    @Test
    void doctorConfirmationClearsWhenEveryDoctorConfirms() {
        DenialRule rule = missingField("{\"field\":\"doctorConfirmation\"}");
        Claim claim = claim("Aetna", "PA-1");
        claim.getClaimDoctors().add(doctor(claim, true));
        claim.getClaimDoctors().add(doctor(claim, true));

        assertTrue(engine.evaluate(claim, java.util.List.of(rule)).isEmpty());
    }

    @Test
    void preAuthRuleAppliesOnlyToTheNamedInsurer() {
        DenialRule rule = missingField(
                "{\"field\":\"preAuthNumber\",\"insurerName\":\"BlueCross BlueShield\"}");
        Claim otherInsurer = claim("Aetna", null);
        Claim blueCross = claim("BlueCross BlueShield", null);

        assertTrue(engine.evaluate(otherInsurer, java.util.List.of(rule)).isEmpty());
        assertEquals(1, engine.evaluate(blueCross, java.util.List.of(rule)).size());
    }

    @Test
    void missingModifierFlagsABlankModifierOnTheTargetCode() {
        DenialRule rule = DenialRule.builder()
                .ruleName("Modifier 25")
                .conditionType(RuleConditionType.MISSING_MODIFIER)
                .conditionLogic("{\"procedureCode\":\"99213\",\"requiredModifier\":\"25\"}")
                .severity(RuleSeverity.HIGH)
                .message("Add modifier 25")
                .active(true)
                .build();
        Claim claim = claim("Aetna", "PA-1");
        claim.getClaimProcedureCodes().add(ClaimProcedureCode.builder()
                .claim(claim)
                .procedureCode(ProcedureCode.builder().code("99213").description("Visit").build())
                .modifier(null)
                .build());

        assertEquals(1, engine.evaluate(claim, java.util.List.of(rule)).size());
    }

    @Test
    void sameDayModifierStaysQuietWhenTheVisitIsTheOnlyProcedure() {
        DenialRule rule = DenialRule.builder()
                .ruleName("Same-day modifier")
                .conditionType(RuleConditionType.MISSING_MODIFIER)
                .conditionLogic("{\"procedureCode\":\"99213\",\"requiredModifier\":\"25\",\"onlyWithOtherProcedure\":true}")
                .severity(RuleSeverity.MEDIUM)
                .message("Add modifier 25")
                .active(true)
                .build();
        Claim claim = claim("Aetna", "PA-1");
        claim.getClaimProcedureCodes().add(ClaimProcedureCode.builder()
                .claim(claim)
                .procedureCode(ProcedureCode.builder().code("99213").description("Visit").build())
                .modifier(null)
                .build());

        assertTrue(engine.evaluate(claim, java.util.List.of(rule)).isEmpty());
    }

    @Test
    void codeMismatchRequiresBothCodes() {
        DenialRule rule = DenialRule.builder()
                .ruleName("Mismatch")
                .conditionType(RuleConditionType.CODE_MISMATCH)
                .conditionLogic("{\"diagnosisCode\":\"J20.9\",\"incompatibleProcedureCode\":\"73721\"}")
                .severity(RuleSeverity.HIGH)
                .message("Incompatible")
                .active(true)
                .build();
        Claim claim = claim("Aetna", "PA-1");
        claim.getClaimDiagnosisCodes().add(ClaimDiagnosisCode.builder()
                .claim(claim)
                .diagnosisCode(DiagnosisCode.builder().code("J20.9").description("Bronchitis").build())
                .build());

        assertTrue(engine.evaluate(claim, java.util.List.of(rule)).isEmpty());
    }

    private DenialRule missingField(String json) {
        return DenialRule.builder()
                .ruleName("Missing field")
                .conditionType(RuleConditionType.MISSING_FIELD)
                .conditionLogic(json)
                .severity(RuleSeverity.HIGH)
                .message("Missing")
                .active(true)
                .build();
    }

    private Claim claim(String insurerName, String preAuthNumber) {
        return Claim.builder()
                .insurer(Insurer.builder().name(insurerName).build())
                .preAuthNumber(preAuthNumber)
                .build();
    }

    private ClaimDoctor doctor(Claim claim, boolean confirmed) {
        return ClaimDoctor.builder()
                .claim(claim)
                .doctor(User.builder().role(Role.DOCTOR).username("doctor").build())
                .confirmed(confirmed)
                .build();
    }
}
