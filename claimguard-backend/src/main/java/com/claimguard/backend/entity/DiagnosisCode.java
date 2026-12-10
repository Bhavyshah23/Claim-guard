package com.claimguard.backend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "diagnosis_code", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"clinic_id", "code"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiagnosisCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clinic_id")
    @lombok.ToString.Exclude
    @lombok.EqualsAndHashCode.Exclude
    private Clinic clinic;

    // e.g. "J20.9" - ICD-10-style code. Unique per clinic, not across clinics.
    @Column(nullable = false, length = 20)
    private String code;

    @Column(nullable = false, length = 255)
    private String description;

    @Column(length = 100)
    private String category;
}