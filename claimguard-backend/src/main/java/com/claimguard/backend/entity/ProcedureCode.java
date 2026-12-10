package com.claimguard.backend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "procedure_code", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"clinic_id", "code"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProcedureCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clinic_id")
    @lombok.ToString.Exclude
    @lombok.EqualsAndHashCode.Exclude
    private Clinic clinic;

    // e.g. "99213" - CPT-style code. Unique per clinic, not across clinics.
    @Column(nullable = false, length = 20)
    private String code;

    @Column(nullable = false, length = 255)
    private String description;

    @Column(length = 100)
    private String category;
}