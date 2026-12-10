package com.claimguard.backend.service;

import com.claimguard.backend.entity.Claim;
import com.claimguard.backend.entity.ClaimDoctor;
import com.claimguard.backend.entity.ClaimStatus;
import com.claimguard.backend.entity.Clinic;
import com.claimguard.backend.entity.Insurer;
import com.claimguard.backend.entity.Patient;
import com.claimguard.backend.entity.Role;
import com.claimguard.backend.entity.User;
import com.claimguard.backend.repository.ClaimDoctorRepository;
import com.claimguard.backend.repository.ClaimRepository;
import com.claimguard.backend.repository.DenialRuleRepository;
import com.claimguard.backend.repository.DiagnosisCodeRepository;
import com.claimguard.backend.repository.InsurerRepository;
import com.claimguard.backend.repository.PatientRepository;
import com.claimguard.backend.repository.ProcedureCodeRepository;
import com.claimguard.backend.repository.UserRepository;
import com.claimguard.backend.security.CurrentUserProvider;
import com.claimguard.backend.security.CustomUserDetails;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClaimServiceSubmitTest {

    @Mock
    private ClaimRepository claimRepository;
    @Mock
    private PatientRepository patientRepository;
    @Mock
    private InsurerRepository insurerRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private DiagnosisCodeRepository diagnosisCodeRepository;
    @Mock
    private ProcedureCodeRepository procedureCodeRepository;
    @Mock
    private DenialRuleRepository denialRuleRepository;
    @Mock
    private ClaimDoctorRepository claimDoctorRepository;
    @Mock
    private RuleEngineService ruleEngineService;
    @Mock
    private RiskScoreCalculator riskScoreCalculator;
    @Mock
    private CurrentUserProvider currentUserProvider;
    @Mock
    private ObjectMapper objectMapper;

    @InjectMocks
    private ClaimService claimService;

    @Test
    void submitRejectsACleanClaimWhileADoctorIsUnconfirmed() {
        Claim claim = claim(false, true);
        when(currentUserProvider.getCurrentClinicId()).thenReturn(1L);
        when(currentUserProvider.getCurrentUser()).thenReturn(staff());
        when(claimRepository.findById(7L)).thenReturn(Optional.of(claim));

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class, () -> claimService.submitClaim(7L));

        assertTrue(error.getMessage().contains("doctor"));
        assertEquals(ClaimStatus.CHECKED_CLEAN, claim.getStatus());
    }

    @Test
    void submitMovesAFullyConfirmedCleanClaimToSubmitted() {
        Claim claim = claim(true, true);
        when(currentUserProvider.getCurrentClinicId()).thenReturn(1L);
        when(currentUserProvider.getCurrentUser()).thenReturn(staff());
        when(claimRepository.findById(7L)).thenReturn(Optional.of(claim));
        when(claimRepository.save(claim)).thenReturn(claim);

        assertEquals(ClaimStatus.SUBMITTED, claimService.submitClaim(7L).getStatus());
    }

    private CustomUserDetails staff() {
        User staff = User.builder().id(9L).username("billing").role(Role.BILLING_STAFF).build();
        return new CustomUserDetails(staff);
    }

    private Claim claim(boolean firstConfirmed, boolean secondConfirmed) {
        Clinic clinic = Clinic.builder().id(1L).name("Demo").build();
        Claim claim = Claim.builder()
                .id(7L)
                .clinic(clinic)
                .patient(Patient.builder().id(4L).firstName("Ada").lastName("Lovelace").build())
                .insurer(Insurer.builder().id(2L).clinic(clinic).name("Aetna").build())
                .createdBy(User.builder().id(9L).username("billing").role(Role.BILLING_STAFF).build())
                .dateOfService(LocalDate.of(2026, 12, 1))
                .policyNumber("AE-1")
                .status(ClaimStatus.CHECKED_CLEAN)
                .riskScore(0)
                .build();
        claim.getClaimDoctors().add(doctor(claim, 3L, firstConfirmed));
        claim.getClaimDoctors().add(doctor(claim, 4L, secondConfirmed));
        return claim;
    }

    private ClaimDoctor doctor(Claim claim, Long id, boolean confirmed) {
        return ClaimDoctor.builder()
                .claim(claim)
                .doctor(User.builder().id(id).username("doctor" + id).role(Role.DOCTOR).build())
                .confirmed(confirmed)
                .build();
    }
}
