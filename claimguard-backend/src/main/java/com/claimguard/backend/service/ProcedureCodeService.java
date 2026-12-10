package com.claimguard.backend.service;

import com.claimguard.backend.dto.CodeRequest;
import com.claimguard.backend.dto.CodeResponse;
import com.claimguard.backend.entity.Clinic;
import com.claimguard.backend.entity.ProcedureCode;
import com.claimguard.backend.exception.ResourceNotFoundException;
import com.claimguard.backend.repository.ClaimProcedureCodeRepository;
import com.claimguard.backend.repository.ClinicRepository;
import com.claimguard.backend.repository.ProcedureCodeRepository;
import com.claimguard.backend.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProcedureCodeService {

    private final ProcedureCodeRepository procedureCodeRepository;
    private final ClaimProcedureCodeRepository claimProcedureCodeRepository;
    private final ClinicRepository clinicRepository;
    private final CurrentUserProvider currentUserProvider;

    public List<CodeResponse> getAllCodes() {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        return procedureCodeRepository.findByClinicId(clinicId).stream().map(this::toResponse).toList();
    }

    public CodeResponse createCode(CodeRequest request) {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        String code = request.getCode().trim();
        if (procedureCodeRepository.existsByClinicIdAndCodeIgnoreCase(clinicId, code)) {
            throw new IllegalArgumentException("This procedure code already exists");
        }

        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new ResourceNotFoundException("Clinic not found"));

        ProcedureCode procedureCode = ProcedureCode.builder()
                .clinic(clinic)
                .code(code)
                .description(request.getDescription())
                .category(request.getCategory())
                .build();
        return toResponse(procedureCodeRepository.save(procedureCode));
    }

    public void deleteCode(Long id) {
        ProcedureCode procedureCode = getCodeScoped(id);
        if (claimProcedureCodeRepository.existsByProcedureCode_Id(id)) {
            throw new IllegalArgumentException(
                    "Cannot delete this procedure code — it is already used on a claim.");
        }
        procedureCodeRepository.delete(procedureCode);
    }

    private ProcedureCode getCodeScoped(Long id) {
        Long clinicId = currentUserProvider.getCurrentClinicId();
        ProcedureCode procedureCode = procedureCodeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Procedure code not found with id: " + id));
        if (procedureCode.getClinic() == null || !procedureCode.getClinic().getId().equals(clinicId)) {
            throw new ResourceNotFoundException("Procedure code not found with id: " + id);
        }
        return procedureCode;
    }

    private CodeResponse toResponse(ProcedureCode code) {
        return CodeResponse.builder()
                .id(code.getId())
                .code(code.getCode())
                .description(code.getDescription())
                .category(code.getCategory())
                .build();
    }
}
