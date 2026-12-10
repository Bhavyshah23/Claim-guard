package com.claimguard.backend.service;

import com.claimguard.backend.dto.CodeRequest;
import com.claimguard.backend.dto.CodeResponse;
import com.claimguard.backend.entity.Clinic;
import com.claimguard.backend.entity.DiagnosisCode;
import com.claimguard.backend.exception.ResourceNotFoundException;
import com.claimguard.backend.repository.ClaimDiagnosisCodeRepository;
import com.claimguard.backend.repository.ClinicRepository;
import com.claimguard.backend.repository.DiagnosisCodeRepository;
import com.claimguard.backend.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DiagnosisCodeService {

    private final DiagnosisCodeRepository diagnosisCodeRepository;
    private final ClaimDiagnosisCodeRepository claimDiagnosisCodeRepository;
    private final ClinicRepository clinicRepository;
    private final CurrentUserProvider currentUserProvider;

    public List<CodeResponse> getAllCodes() {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        return diagnosisCodeRepository.findByClinicId(clinicId).stream().map(this::toResponse).toList();
    }

    public CodeResponse createCode(CodeRequest request) {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        String code = request.getCode().trim();
        if (diagnosisCodeRepository.existsByClinicIdAndCodeIgnoreCase(clinicId, code)) {
            throw new IllegalArgumentException("This diagnosis code already exists");
        }

        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new ResourceNotFoundException("Clinic not found"));

        DiagnosisCode diagnosisCode = DiagnosisCode.builder()
                .clinic(clinic)
                .code(code)
                .description(request.getDescription())
                .category(request.getCategory())
                .build();
        return toResponse(diagnosisCodeRepository.save(diagnosisCode));
    }

    public void deleteCode(Long id) {
        DiagnosisCode diagnosisCode = getCodeScoped(id);
        if (claimDiagnosisCodeRepository.existsByDiagnosisCode_Id(id)) {
            throw new IllegalArgumentException(
                    "Cannot delete this diagnosis code — it is already used on a claim.");
        }
        diagnosisCodeRepository.delete(diagnosisCode);
    }

    private DiagnosisCode getCodeScoped(Long id) {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        DiagnosisCode diagnosisCode = diagnosisCodeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Diagnosis code not found with id: " + id));
        if (diagnosisCode.getClinic() == null || !diagnosisCode.getClinic().getId().equals(clinicId)) {
            throw new ResourceNotFoundException("Diagnosis code not found with id: " + id);
        }
        return diagnosisCode;
    }

    private CodeResponse toResponse(DiagnosisCode code) {
        return CodeResponse.builder()
                .id(code.getId())
                .code(code.getCode())
                .description(code.getDescription())
                .category(code.getCategory())
                .build();
    }
}
