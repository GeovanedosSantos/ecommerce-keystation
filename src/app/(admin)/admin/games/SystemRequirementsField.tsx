"use client";

import type { SystemRequirements } from "@/core/modules/product/types";
import styles from "../admin.module.css";

type Unit = "GB" | "MB";

type BlockDraft = {
  os: string;
  processor: string;
  ram: string;
  ramUnit: Unit;
  gpu: string;
  disk_space: string;
  diskUnit: Unit;
};

export type RequirementsDraft = { minimum: BlockDraft; recommended: BlockDraft };

const emptyBlock: BlockDraft = {
  os: "",
  processor: "",
  ram: "",
  ramUnit: "GB",
  gpu: "",
  disk_space: "",
  diskUnit: "GB",
};

type Block = SystemRequirements["minimum"];

function blockToDraft(block: Block): BlockDraft {
  return {
    os: block.os,
    processor: block.processor,
    ram: String(block.ram.value),
    ramUnit: block.ram.unit,
    gpu: block.gpu,
    disk_space: String(block.disk_space.value),
    diskUnit: block.disk_space.unit,
  };
}

export function requirementsToDraft(value: SystemRequirements | null): RequirementsDraft {
  return value
    ? { minimum: blockToDraft(value.minimum), recommended: blockToDraft(value.recommended) }
    : { minimum: { ...emptyBlock }, recommended: { ...emptyBlock } };
}

const toNumber = (raw: string) => Number.parseFloat(raw.replace(",", "."));

function draftToBlock(draft: BlockDraft): Block {
  return {
    os: draft.os,
    processor: draft.processor,
    ram: { value: toNumber(draft.ram), unit: draft.ramUnit },
    gpu: draft.gpu,
    disk_space: { value: toNumber(draft.disk_space), unit: draft.diskUnit },
  };
}

/** Converte o rascunho para o formato do `systemRequirementsSchema`; a validação fica no servidor. */
export function draftToRequirements(draft: RequirementsDraft): SystemRequirements {
  return { minimum: draftToBlock(draft.minimum), recommended: draftToBlock(draft.recommended) };
}

type SystemRequirementsFieldProps = {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  value: RequirementsDraft;
  onChange: (value: RequirementsDraft) => void;
  platformNames: string[];
  fieldErrors: Record<string, string>;
};

const BLOCKS = [
  { key: "minimum", label: "Mínimos" },
  { key: "recommended", label: "Recomendados" },
] as const;

export function SystemRequirementsField({
  enabled,
  onEnabledChange,
  value,
  onChange,
  platformNames,
  fieldErrors,
}: SystemRequirementsFieldProps) {
  function update(block: keyof RequirementsDraft, field: keyof BlockDraft, next: string) {
    onChange({ ...value, [block]: { ...value[block], [field]: next } });
  }

  // Erros do Zod chegam como "systemRequirements.minimum.ram.value", por exemplo.
  const errorFor = (block: string, field: string) => {
    const prefix = `systemRequirements.${block}.${field}`;
    return Object.entries(fieldErrors).find(([path]) => path.startsWith(prefix))?.[1];
  };
  const generalError = fieldErrors.systemRequirements;

  return (
    <div className={styles.formCard}>
      <div className={styles.cardHeaderWithBadge}>
        <h3 className={styles.cardTitleH3}>Requisitos de sistema</h3>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onEnabledChange(e.target.checked)}
          />
          Informar requisitos
        </label>
      </div>

      <span className={styles.compatNote}>
        Exibidos na página do produto para: {platformNames.join(", ")}.
      </span>
      {generalError && <span className={styles.fieldError}>{generalError}</span>}

      {enabled && (
        <div className={styles.requirementsGrid}>
          {BLOCKS.map(({ key, label }) => {
            const block = value[key];
            const id = (field: string) => `req-${key}-${field}`;
            return (
              <fieldset key={key} className={styles.requirementsBlock}>
                <legend className={styles.requirementsLegend}>{label}</legend>

                {(
                  [
                    ["os", "Sistema operacional", "Windows 10 64-bit"],
                    ["processor", "Processador", "Intel Core i5-8400"],
                    ["gpu", "Placa de vídeo", "GTX 1060 6GB"],
                  ] as const
                ).map(([field, fieldLabel, placeholder]) => (
                  <div key={field} className={styles.inputGroup}>
                    <label htmlFor={id(field)} className={styles.inputLabel}>
                      {fieldLabel} *
                    </label>
                    <input
                      id={id(field)}
                      type="text"
                      required
                      value={block[field]}
                      onChange={(e) => update(key, field, e.target.value)}
                      placeholder={placeholder}
                      className={styles.inputField}
                    />
                    {errorFor(key, field) && (
                      <span className={styles.fieldError}>{errorFor(key, field)}</span>
                    )}
                  </div>
                ))}

                {(
                  [
                    ["ram", "ramUnit", "Memória RAM", "8"],
                    ["disk_space", "diskUnit", "Espaço em disco", "60"],
                  ] as const
                ).map(([field, unitField, fieldLabel, placeholder]) => (
                  <div key={field} className={styles.inputGroup}>
                    <label htmlFor={id(field)} className={styles.inputLabel}>
                      {fieldLabel} *
                    </label>
                    <div className={styles.urlImportRow}>
                      <input
                        id={id(field)}
                        type="number"
                        required
                        min="0"
                        step="any"
                        value={block[field]}
                        onChange={(e) => update(key, field, e.target.value)}
                        placeholder={placeholder}
                        className={styles.inputField}
                      />
                      <select
                        aria-label={`Unidade de ${fieldLabel.toLowerCase()}`}
                        value={block[unitField]}
                        onChange={(e) => update(key, unitField, e.target.value)}
                        className={`${styles.inputField} ${styles.unitSelect}`}
                      >
                        <option value="GB">GB</option>
                        <option value="MB">MB</option>
                      </select>
                    </div>
                    {errorFor(key, field) && (
                      <span className={styles.fieldError}>{errorFor(key, field)}</span>
                    )}
                  </div>
                ))}
              </fieldset>
            );
          })}
        </div>
      )}
    </div>
  );
}
