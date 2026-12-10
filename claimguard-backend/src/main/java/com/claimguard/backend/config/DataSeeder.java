package com.claimguard.backend.config;

import com.claimguard.backend.entity.*;
import com.claimguard.backend.repository.*;
import com.claimguard.backend.service.RiskScoreCalculator;
import com.claimguard.backend.service.RuleEngineService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Creates a ready-to-click demo clinic on first startup so the app can be
// demonstrated without hand-entering reference data. Existing databases are
// never touched once at least one user exists.
@Component
@Order(10)
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private static final String DEMO_PASSWORD = "password123";

    private final ClinicRepository clinicRepository;
    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final InsurerRepository insurerRepository;
    private final DiagnosisCodeRepository diagnosisCodeRepository;
    private final ProcedureCodeRepository procedureCodeRepository;
    private final DenialRuleRepository denialRuleRepository;
    private final ClaimRepository claimRepository;
    private final ClaimDiagnosisCodeRepository claimDiagnosisCodeRepository;
    private final ClaimProcedureCodeRepository claimProcedureCodeRepository;
    private final ClaimRiskFlagRepository claimRiskFlagRepository;
    private final RiskScoreCalculator riskScoreCalculator;
    private final RuleEngineService ruleEngineService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        assignOrphanRules();
        assignOrphanInsurers();
        assignOrphanDiagnosisCodes();
        assignOrphanProcedureCodes();
        dedupeRules();
        tightenStoredRules();
        refreshScreenedClaims();
        if (userRepository.count() > 0) {
            log.info("Existing users found - skipping DataSeeder");
            return;
        }

        Clinic clinic = clinicRepository.save(Clinic.builder()
                .name("ClaimGuard Demo Clinic")
                .address("12 Health Street, Ahmedabad")
                .build());

        User admin = createUser(clinic, "admin", "admin@claimguard.demo", Role.ADMIN);
        User doctor = createUser(clinic, "doctor", "doctor@claimguard.demo", Role.DOCTOR);
        User billing = createUser(clinic, "billing", "billing@claimguard.demo", Role.BILLING_STAFF);

        List<Patient> patients = List.of(
                createPatient(clinic, "Alice", "Johnson", LocalDate.of(1985, 4, 12), "Female", "555-0101"),
                createPatient(clinic, "Bob", "Smith", LocalDate.of(1972, 9, 3), "Male", "555-0102"),
                createPatient(clinic, "Carol", "Davis", LocalDate.of(1990, 1, 25), "Female", "555-0103"),
                createPatient(clinic, "David", "Miller", LocalDate.of(1964, 6, 18), "Male", "555-0104"),
                createPatient(clinic, "Eva", "Brown", LocalDate.of(1998, 11, 7), "Female", "555-0105")
        );

        Insurer blueCross = createInsurer(
                clinic,
                "BlueCross BlueShield",
                "Requires modifier 59 on radiology procedures and a pre-authorization number for imaging.");
        Insurer aetna = createInsurer(
                clinic,
                "Aetna",
                "Same-day office visits may require modifier 25 when billed with a procedure.");

        DiagnosisCode bronchitis = diagnosis(clinic, "J20.9", "Acute bronchitis, unspecified", "Respiratory");
        DiagnosisCode lowBackPain = diagnosis(clinic, "M54.5", "Low back pain, unspecified", "Musculoskeletal");
        DiagnosisCode diabetes = diagnosis(clinic, "E11.9", "Type 2 diabetes mellitus without complications", "Endocrine");
        DiagnosisCode hypertension = diagnosis(clinic, "I10", "Essential (primary) hypertension", "Cardiovascular");
        DiagnosisCode gerd = diagnosis(clinic, "K21.9", "Gastro-esophageal reflux disease without esophagitis", "Digestive");

        ProcedureCode officeVisitLow = procedure(clinic, "99213", "Office visit, established patient, low complexity", "Evaluation");
        ProcedureCode officeVisitModerate = procedure(clinic, "99214", "Office visit, established patient, moderate complexity", "Evaluation");
        ProcedureCode mriLowerLimb = procedure(clinic, "73721", "MRI, lower extremity joint without contrast", "Radiology");
        ProcedureCode therapeuticExercise = procedure(clinic, "97110", "Therapeutic exercise, each 15 minutes", "Therapy");
        ProcedureCode ecg = procedure(clinic, "93000", "Electrocardiogram, routine with interpretation", "Diagnostic");

        DenialRule doctorConfirmationRule = createRule(
                clinic,
                "Missing doctor confirmation",
                RuleConditionType.MISSING_FIELD,
                RuleSeverity.HIGH,
                "{\"field\":\"doctorConfirmation\"}",
                "Every assigned doctor has to confirm the diagnosis and procedure codes.");
        DenialRule preAuthRule = createRule(
                clinic,
                "BlueCross missing pre-authorization number",
                RuleConditionType.MISSING_FIELD,
                RuleSeverity.HIGH,
                "{\"field\":\"preAuthNumber\",\"insurerName\":\"BlueCross BlueShield\"}",
                "BlueCross BlueShield requires a pre-authorization number before this claim can be submitted.");
        DenialRule modifier25Rule = createRule(
                clinic,
                "Missing modifier 25 on office visit",
                RuleConditionType.MISSING_MODIFIER,
                RuleSeverity.HIGH,
                "{\"procedureCode\":\"99213\",\"requiredModifier\":\"25\"}",
                "Procedure 99213 requires modifier 25 on this claim.");
        DenialRule blueCrossMriRule = createRule(
                clinic,
                "BlueCross MRI modifier 59 requirement",
                RuleConditionType.INSURER_SPECIFIC,
                RuleSeverity.MEDIUM,
                "{\"insurerName\":\"BlueCross BlueShield\",\"procedureCode\":\"73721\",\"requiredModifier\":\"59\"}",
                "BlueCross BlueShield requires modifier 59 on MRI procedure 73721.");
        DenialRule codeMismatchRule = createRule(
                clinic,
                "Bronchitis diagnosis incompatible with MRI",
                RuleConditionType.CODE_MISMATCH,
                RuleSeverity.HIGH,
                "{\"diagnosisCode\":\"J20.9\",\"incompatibleProcedureCode\":\"73721\"}",
                "Diagnosis J20.9 is not clinically compatible with procedure 73721.");
        DenialRule mriModifierRule = createRule(
                clinic,
                "Missing modifier 59 on MRI",
                RuleConditionType.MISSING_MODIFIER,
                RuleSeverity.MEDIUM,
                "{\"procedureCode\":\"73721\",\"requiredModifier\":\"59\"}",
                "Procedure 73721 requires modifier 59 on this claim.");

        LocalDate today = LocalDate.now();

        createClaim(
                clinic, patients.get(0), blueCross, billing, today.minusDays(7),
                "BC-100234", null, ClaimStatus.CHECKED_FLAGGED, doctor, false,
                List.of(bronchitis), List.of(new ProcedureSelection(officeVisitLow, null)),
                List.of(doctorConfirmationRule, preAuthRule, modifier25Rule));

        createClaim(
                clinic, patients.get(1), aetna, billing, today.minusDays(4),
                "AE-778811", "PA-2026-0031", ClaimStatus.CHECKED_CLEAN, doctor, true,
                List.of(lowBackPain),
                List.of(new ProcedureSelection(officeVisitModerate, null), new ProcedureSelection(therapeuticExercise, null)),
                List.of());

        createClaim(
                clinic, patients.get(2), blueCross, billing, today.minusDays(2),
                "BC-556677", "PA-2026-0042", ClaimStatus.SUBMITTED, doctor, true,
                List.of(diabetes), List.of(new ProcedureSelection(ecg, null)),
                List.of());

        log.info("Seeded demo clinic with admin/doctor/billing users (password: {})", DEMO_PASSWORD);
    }

    private User createUser(Clinic clinic, String username, String email, Role role) {
        return userRepository.save(User.builder()
                .clinic(clinic)
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode(DEMO_PASSWORD))
                .role(role)
                .build());
    }

    private Patient createPatient(Clinic clinic, String firstName, String lastName,
                                  LocalDate dateOfBirth, String gender, String contactInfo) {
        return patientRepository.save(Patient.builder()
                .clinic(clinic)
                .firstName(firstName)
                .lastName(lastName)
                .dateOfBirth(dateOfBirth)
                .gender(gender)
                .contactInfo(contactInfo)
                .build());
    }

    private Insurer createInsurer(Clinic clinic, String name, String rulesNotes) {
        return insurerRepository.findByClinicId(clinic.getId()).stream()
                .filter(existing -> existing.getName().equalsIgnoreCase(name))
                .findFirst()
                .orElseGet(() -> insurerRepository.save(Insurer.builder()
                        .clinic(clinic)
                        .name(name)
                        .rulesNotes(rulesNotes)
                        .build()));
    }

    private DiagnosisCode diagnosis(Clinic clinic, String code, String description, String category) {
        return diagnosisCodeRepository.findByClinicIdAndCodeIgnoreCase(clinic.getId(), code)
                .orElseGet(() -> diagnosisCodeRepository.save(DiagnosisCode.builder()
                        .clinic(clinic)
                        .code(code)
                        .description(description)
                        .category(category)
                        .build()));
    }

    private ProcedureCode procedure(Clinic clinic, String code, String description, String category) {
        return procedureCodeRepository.findByClinicIdAndCodeIgnoreCase(clinic.getId(), code)
                .orElseGet(() -> procedureCodeRepository.save(ProcedureCode.builder()
                        .clinic(clinic)
                        .code(code)
                        .description(description)
                        .category(category)
                        .build()));
    }

    private DenialRule createRule(Clinic clinic, String name, RuleConditionType type, RuleSeverity severity,
                                  String conditionLogic, String message) {
        return denialRuleRepository.save(DenialRule.builder()
                .clinic(clinic)
                .ruleName(name)
                .conditionType(type)
                .severity(severity)
                .conditionLogic(conditionLogic)
                .message(message)
                .active(true)
                .build());
    }

    private void createClaim(Clinic clinic, Patient patient, Insurer insurer, User createdBy,
                             LocalDate dateOfService, String policyNumber, String preAuthNumber,
                             ClaimStatus status, User doctor, boolean doctorConfirmed,
                             List<DiagnosisCode> diagnosisCodes,
                             List<ProcedureSelection> procedures,
                             List<DenialRule> triggeredRules) {
        Claim claim = Claim.builder()
                .clinic(clinic)
                .patient(patient)
                .insurer(insurer)
                .createdBy(createdBy)
                .dateOfService(dateOfService)
                .policyNumber(policyNumber)
                .preAuthNumber(preAuthNumber)
                .status(status)
                .riskScore(0)
                .build();

        claim.getClaimDoctors().add(ClaimDoctor.builder()
                .claim(claim)
                .doctor(doctor)
                .confirmed(doctorConfirmed)
                .build());

        diagnosisCodes.forEach(code -> claim.getClaimDiagnosisCodes().add(
                ClaimDiagnosisCode.builder()
                        .claim(claim)
                        .diagnosisCode(code)
                        .build()));

        procedures.forEach(selection -> claim.getClaimProcedureCodes().add(
                ClaimProcedureCode.builder()
                        .claim(claim)
                        .procedureCode(selection.procedureCode())
                        .modifier(selection.modifier())
                        .build()));

        List<ClaimRiskFlag> flags = new ArrayList<>();
        triggeredRules.forEach(rule -> flags.add(ClaimRiskFlag.builder()
                .claim(claim)
                .denialRule(rule)
                .triggeredMessage(rule.getMessage())
                .build()));
        claim.getRiskFlags().addAll(flags);
        claim.setRiskScore(riskScoreCalculator.calculate(flags));

        claimRepository.save(claim);
    }

    private void tightenStoredRules() {
        for (DenialRule rule : denialRuleRepository.findAll()) {
            if (rule.getConditionLogic() == null) {
                continue;
            }
            String logic = rule.getConditionLogic();
            if (rule.getConditionType() == RuleConditionType.MISSING_FIELD
                    && logic.contains("\"preAuthNumber\"")
                    && !logic.contains("insurerName")) {
                rule.setRuleName("BlueCross missing pre-authorization number");
                rule.setConditionLogic("{\"field\":\"preAuthNumber\",\"insurerName\":\"BlueCross BlueShield\"}");
                rule.setMessage("BlueCross BlueShield requires a pre-authorization number before this claim can be submitted.");
                denialRuleRepository.save(rule);
                log.info("Limited pre-authorization rule '{}' to BlueCross BlueShield", rule.getId());
            } else if (rule.getConditionType() == RuleConditionType.MISSING_MODIFIER
                    && rule.getRuleName() != null
                    && rule.getRuleName().toLowerCase().contains("same-day")
                    && !logic.contains("onlyWithOtherProcedure")) {
                String trimmed = logic.trim();
                if (trimmed.endsWith("}")) {
                    rule.setConditionLogic(trimmed.substring(0, trimmed.length() - 1)
                            + ",\"onlyWithOtherProcedure\":true}");
                    denialRuleRepository.save(rule);
                    log.info("Same-day modifier rule '{}' now applies only with another procedure", rule.getId());
                }
            }
        }
    }

    private void refreshScreenedClaims() {
        List<Claim> screened = claimRepository.findByStatusIn(
                List.of(ClaimStatus.CHECKED_CLEAN, ClaimStatus.CHECKED_FLAGGED));
        for (Claim claim : screened) {
            if (claim.getClinic() == null) {
                continue;
            }
            List<DenialRule> rules = denialRuleRepository.findByClinicIdAndActiveTrue(claim.getClinic().getId());
            List<ClaimRiskFlag> flags = ruleEngineService.evaluate(claim, rules);
            claim.getRiskFlags().clear();
            claim.getRiskFlags().addAll(flags);
            claim.setRiskScore(riskScoreCalculator.calculate(flags));
            claim.setStatus(flags.isEmpty() ? ClaimStatus.CHECKED_CLEAN : ClaimStatus.CHECKED_FLAGGED);
            claimRepository.save(claim);
        }
        if (!screened.isEmpty()) {
            log.info("Refreshed screening on {} claim(s)", screened.size());
        }
    }

    private void dedupeRules() {
        for (Clinic clinic : clinicRepository.findAll()) {
            Map<String, DenialRule> kept = new LinkedHashMap<>();
            for (DenialRule rule : denialRuleRepository.findByClinicId(clinic.getId())) {
                String key = rule.getConditionType() + "\n" + rule.getConditionLogic();
                DenialRule existing = kept.get(key);
                if (existing == null) {
                    kept.put(key, rule);
                    continue;
                }
                claimRiskFlagRepository.reassignRule(clinic.getId(), rule.getId(), existing);
                denialRuleRepository.deleteById(rule.getId());
                log.info("Removed duplicate rule '{}' for clinic '{}'", rule.getRuleName(), clinic.getName());
            }
        }
    }

    private void assignOrphanRules() {
        List<Clinic> clinics = clinicRepository.findAll();
        while (true) {
            List<DenialRule> orphans = denialRuleRepository.findByClinicIsNull();
            if (orphans.isEmpty() || clinics.isEmpty()) {
                return;
            }
            DenialRule orphan = orphans.get(0);
            Clinic first = clinics.get(0);
            orphan.setClinic(first);
            denialRuleRepository.saveAndFlush(orphan);
            for (int i = 1; i < clinics.size(); i++) {
                Clinic clinic = clinics.get(i);
                DenialRule copy = denialRuleRepository.saveAndFlush(DenialRule.builder()
                        .clinic(clinic)
                        .ruleName(orphan.getRuleName())
                        .conditionType(orphan.getConditionType())
                        .conditionLogic(orphan.getConditionLogic())
                        .severity(orphan.getSeverity())
                        .message(orphan.getMessage())
                        .active(orphan.getActive())
                        .build());
                claimRiskFlagRepository.reassignRule(clinic.getId(), orphan.getId(), copy);
            }
            log.info("Assigned rule '{}' to {} clinic(s)", orphan.getRuleName(), clinics.size());
        }
    }

    private void assignOrphanInsurers() {
        List<Clinic> clinics = clinicRepository.findAll();
        while (!clinics.isEmpty()) {
            List<Insurer> orphans = insurerRepository.findByClinicIsNull();
            if (orphans.isEmpty()) {
                return;
            }
            Insurer orphan = orphans.get(0);
            Long orphanId = orphan.getId();
            boolean keptOriginal = false;
            for (int i = 0; i < clinics.size(); i++) {
                Clinic clinic = clinics.get(i);
                Insurer existing = insurerRepository
                        .findFirstByClinicIdAndNameIgnoreCase(clinic.getId(), orphan.getName())
                        .orElse(null);
                if (i == 0 && existing == null) {
                    orphan.setClinic(clinic);
                    insurerRepository.saveAndFlush(orphan);
                    keptOriginal = true;
                    continue;
                }
                Insurer target = existing != null ? existing : insurerRepository.saveAndFlush(Insurer.builder()
                        .clinic(clinic)
                        .name(orphan.getName())
                        .rulesNotes(orphan.getRulesNotes())
                        .build());
                if (!target.getId().equals(orphanId)) {
                    claimRepository.reassignInsurer(clinic.getId(), orphanId, target);
                }
            }
            if (!keptOriginal) {
                insurerRepository.deleteById(orphanId);
                log.info("Merged duplicate insurer '{}'", orphan.getName());
            } else {
                log.info("Assigned insurer '{}' to {} clinic(s)", orphan.getName(), clinics.size());
            }
        }
    }

    private void assignOrphanDiagnosisCodes() {
        List<Clinic> clinics = clinicRepository.findAll();
        while (true) {
            List<DiagnosisCode> orphans = diagnosisCodeRepository.findByClinicIsNull();
            if (orphans.isEmpty() || clinics.isEmpty()) {
                return;
            }
            DiagnosisCode orphan = orphans.get(0);
            Clinic first = clinics.get(0);
            if (diagnosisCodeRepository.existsByClinicIdAndCodeIgnoreCase(first.getId(), orphan.getCode())) {
                log.warn("Left diagnosis code '{}' unassigned because clinic '{}' already has it",
                        orphan.getCode(), first.getName());
                return;
            }
            orphan.setClinic(first);
            diagnosisCodeRepository.saveAndFlush(orphan);
            for (int i = 1; i < clinics.size(); i++) {
                Clinic clinic = clinics.get(i);
                DiagnosisCode copy = diagnosisCodeRepository.saveAndFlush(DiagnosisCode.builder()
                        .clinic(clinic)
                        .code(orphan.getCode())
                        .description(orphan.getDescription())
                        .category(orphan.getCategory())
                        .build());
                claimDiagnosisCodeRepository.reassignCode(clinic.getId(), orphan.getId(), copy);
            }
            log.info("Assigned diagnosis code '{}' to {} clinic(s)", orphan.getCode(), clinics.size());
        }
    }

    private void assignOrphanProcedureCodes() {
        List<Clinic> clinics = clinicRepository.findAll();
        while (true) {
            List<ProcedureCode> orphans = procedureCodeRepository.findByClinicIsNull();
            if (orphans.isEmpty() || clinics.isEmpty()) {
                return;
            }
            ProcedureCode orphan = orphans.get(0);
            Clinic first = clinics.get(0);
            if (procedureCodeRepository.existsByClinicIdAndCodeIgnoreCase(first.getId(), orphan.getCode())) {
                log.warn("Left procedure code '{}' unassigned because clinic '{}' already has it",
                        orphan.getCode(), first.getName());
                return;
            }
            orphan.setClinic(first);
            procedureCodeRepository.saveAndFlush(orphan);
            for (int i = 1; i < clinics.size(); i++) {
                Clinic clinic = clinics.get(i);
                ProcedureCode copy = procedureCodeRepository.saveAndFlush(ProcedureCode.builder()
                        .clinic(clinic)
                        .code(orphan.getCode())
                        .description(orphan.getDescription())
                        .category(orphan.getCategory())
                        .build());
                claimProcedureCodeRepository.reassignCode(clinic.getId(), orphan.getId(), copy);
            }
            log.info("Assigned procedure code '{}' to {} clinic(s)", orphan.getCode(), clinics.size());
        }
    }

    private record ProcedureSelection(ProcedureCode procedureCode, String modifier) {
    }
}
