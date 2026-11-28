"use client";

import { useState } from "react";
import { KeyRound, Plus, Trash2, Upload } from "lucide-react";
import { parseKeyBatch } from "@/core/modules/key/schema";
import { ProductStatus } from "@/generated/prisma/enums";
import styles from "../admin.module.css";

export type VariantDraft = {
  /** Identificador local da aba (o `id` só existe depois de salva). */
  key: string;
  id?: string;
  platformId: string;
  priceText: string;
  releaseDate: string;
  status: ProductStatus;
  rawKeys: string;
  keyStats?: { available: number; reserved: number; sold: number };
};

type Platform = { id: string; name: string; hasSystemRequirements: boolean };

type VariantsEditorProps = {
  variants: VariantDraft[];
  onChange: (variants: VariantDraft[]) => void;
  platforms: Platform[];
  defaultReleaseDate: string;
  fieldErrors: Record<string, string>;
  isPending: boolean;
  /** Aloca as chaves digitadas numa variant já salva. */
  onAllocateKeys: (variant: VariantDraft) => void;
};

export function newVariantDraft(platformId: string, releaseDate: string, priceText = "99,90"): VariantDraft {
  return {
    key: crypto.randomUUID(),
    platformId,
    priceText,
    releaseDate,
    status: ProductStatus.PUBLISHED,
    rawKeys: "",
  };
}

export function VariantsEditor({
  variants,
  onChange,
  platforms,
  defaultReleaseDate,
  fieldErrors,
  isPending,
  onAllocateKeys,
}: VariantsEditorProps) {
  const [activeKey, setActiveKey] = useState(variants[0]?.key);
  const activeIndex = Math.max(
    0,
    variants.findIndex((v) => v.key === activeKey),
  );
  const active = variants[activeIndex];

  const usedPlatformIds = new Set(variants.map((v) => v.platformId));
  const freePlatforms = platforms.filter((p) => !usedPlatformIds.has(p.id));
  const platformName = (id: string) => platforms.find((p) => p.id === id)?.name ?? "Plataforma";

  function update(patch: Partial<VariantDraft>) {
    onChange(variants.map((v, i) => (i === activeIndex ? { ...v, ...patch } : v)));
  }

  function addPlatform(platformId: string) {
    if (!platformId) return;
    // A nova aba começa com o preço e a data da aba aberta, que costumam ser iguais.
    const draft = newVariantDraft(
      platformId,
      active?.releaseDate ?? defaultReleaseDate,
      active?.priceText,
    );
    onChange([...variants, draft]);
    setActiveKey(draft.key);
  }

  function removeActive() {
    const next = variants.filter((_, i) => i !== activeIndex);
    onChange(next);
    setActiveKey(next[Math.max(0, activeIndex - 1)]?.key);
  }

  const errorFor = (field: string) => fieldErrors[`variants.${activeIndex}.${field}`];
  const parsedKeys = parseKeyBatch(active?.rawKeys ?? "");

  return (
    <div className={styles.formCard}>
      <div className={styles.cardHeaderWithBadge}>
        <h3 className={styles.cardTitleH3}>Plataformas, preço e estoque</h3>
        <KeyRound size={18} className={styles.metricIcon} />
      </div>

      <div className={styles.variantTabs} role="tablist" aria-label="Plataformas do jogo">
        {variants.map((variant, index) => (
          <button
            key={variant.key}
            type="button"
            role="tab"
            aria-selected={index === activeIndex}
            onClick={() => setActiveKey(variant.key)}
            className={`${styles.variantTab} ${index === activeIndex ? styles.variantTabActive : ""}`}
          >
            <span
              className={`${styles.variantTabDot} ${
                variant.status === ProductStatus.PUBLISHED ? styles.variantTabDotPublished : ""
              }`}
            />
            {platformName(variant.platformId)}
            {!variant.id && <span className={styles.variantTabNew}>nova</span>}
          </button>
        ))}

        {freePlatforms.length > 0 && (
          <select
            value=""
            onChange={(e) => addPlatform(e.target.value)}
            aria-label="Adicionar plataforma"
            className={`${styles.inputField} ${styles.addPlatformSelect}`}
          >
            <option value="">+ Adicionar plataforma</option>
            {freePlatforms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {variants.length === 0 && (
        <span className={styles.fieldError}>Adicione ao menos uma plataforma.</span>
      )}

      {active && (
        <div role="tabpanel" className={styles.variantPanel}>
          <div className={styles.row2}>
            <div className={styles.inputGroup}>
              <label htmlFor="variant-platform" className={styles.inputLabel}>
                Plataforma *
              </label>
              <select
                id="variant-platform"
                value={active.platformId}
                onChange={(e) => update({ platformId: e.target.value })}
                disabled={Boolean(active.id)}
                className={styles.inputField}
              >
                {platforms
                  .filter((p) => p.id === active.platformId || !usedPlatformIds.has(p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
              {active.id && (
                <span className={styles.compatNote}>
                  A plataforma de uma variante salva não pode ser trocada.
                </span>
              )}
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="variant-price" className={styles.inputLabel}>
                Preço de venda (R$) *
              </label>
              <input
                id="variant-price"
                type="text"
                inputMode="decimal"
                required
                value={active.priceText}
                onChange={(e) => update({ priceText: e.target.value })}
                placeholder="149,90"
                className={styles.inputField}
              />
              {errorFor("price") && <span className={styles.fieldError}>{errorFor("price")}</span>}
            </div>
          </div>

          <div className={styles.row2}>
            <div className={styles.inputGroup}>
              <label htmlFor="variant-release" className={styles.inputLabel}>
                Data de lançamento *
              </label>
              <input
                id="variant-release"
                type="date"
                required
                value={active.releaseDate}
                onChange={(e) => update({ releaseDate: e.target.value })}
                className={styles.inputField}
              />
              {errorFor("releaseDate") && (
                <span className={styles.fieldError}>{errorFor("releaseDate")}</span>
              )}
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="variant-status" className={styles.inputLabel}>
                Status no catálogo
              </label>
              <select
                id="variant-status"
                value={active.status}
                onChange={(e) => update({ status: e.target.value as ProductStatus })}
                className={styles.inputField}
              >
                <option value={ProductStatus.PUBLISHED}>Publicado (visível na loja)</option>
                <option value={ProductStatus.DISABLED}>Rascunho / Desativado</option>
              </select>
            </div>
          </div>

          {active.keyStats && (
            <div className={styles.keyStatsRow}>
              <span className={styles.keyStatPill}>
                Disponíveis: <strong>{active.keyStats.available}</strong>
              </span>
              <span className={styles.keyStatPill}>
                Reservadas: <strong>{active.keyStats.reserved}</strong>
              </span>
              <span className={styles.keyStatPill}>
                Vendidas: <strong>{active.keyStats.sold}</strong>
              </span>
            </div>
          )}

          <div className={styles.inputGroup}>
            <label htmlFor="variant-keys" className={styles.inputLabel}>
              Chaves de {platformName(active.platformId)} (uma por linha ou separadas por vírgula)
            </label>
            <textarea
              id="variant-keys"
              rows={4}
              value={active.rawKeys}
              onChange={(e) => update({ rawKeys: e.target.value })}
              placeholder={"AAAAA-BBBBB-CCCCC\nDDDDD-EEEEE-FFFFF"}
              className={`${styles.inputField} ${styles.textareaField}`}
            />
          </div>

          <div className={styles.keysSummaryRow}>
            <span>
              {parsedKeys.uniqueKeys.length} chave(s) única(s) pronta(s)
              {parsedKeys.internalDuplicates.length > 0 &&
                ` · ${parsedKeys.internalDuplicates.length} repetida(s) no texto`}
              {!active.id && parsedKeys.uniqueKeys.length > 0 && " · serão alocadas ao salvar"}
            </span>

            <div className={styles.actionRightButtons}>
              {active.id ? (
                <button
                  type="button"
                  disabled={isPending || parsedKeys.uniqueKeys.length === 0}
                  onClick={() => onAllocateKeys(active)}
                  className={styles.draftActionBtn}
                >
                  <Upload size={15} />
                  <span>Alocar chaves no estoque</span>
                </button>
              ) : (
                variants.length > 1 && (
                  <button type="button" onClick={removeActive} className={styles.secondarySmallBtn}>
                    <Trash2 size={12} /> Remover plataforma
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {freePlatforms.length === 0 && platforms.length > 0 && (
        <span className={styles.compatNote}>
          <Plus size={11} /> Todas as plataformas cadastradas já foram adicionadas.
        </span>
      )}
    </div>
  );
}
