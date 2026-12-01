"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Trash2,
  ImagePlus,
  Info,
  Save,
  Plus,
  ShoppingCart,
  CheckCircle2,
  AlertCircle,
  Star,
} from "lucide-react";
import type {
  AdminProductDetail,
  CatalogOptions,
} from "@/core/modules/product/types";
import { slugify } from "@/utils/formatter/slugify";
import { extractYoutubeId } from "@/utils/formatter/youtube";
import { Category, ProductStatus } from "@/generated/prisma/enums";
import {
  allocateKeysBatchAction,
  createAdminGameAction,
  updateAdminGameAction,
  type SaveGameInput,
} from "./actions";
import { GenrePicker } from "./GenrePicker";
import {
  SystemRequirementsField,
  draftToRequirements,
  requirementsToDraft,
} from "./SystemRequirementsField";
import { TrailerField } from "./TrailerField";
import { VariantsEditor, newVariantDraft, type VariantDraft } from "./VariantsEditor";
import { formatReais } from "@/utils/formatter/price";
import styles from "../admin.module.css";

type UploadedImageItem = {
  path: string;
  label: string;
};

type GameFormProps = {
  mode: "create" | "edit";
  options: CatalogOptions;
  initialProduct?: AdminProductDetail;
  defaultReleaseDate?: string;
};

function parsePriceInput(raw: string): number {
  const normalized = raw.replace(/[^\d,.]/g, "").replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Com `cacheComponents`, o Next mantém a página escondida ao navegar e o `useState` guardaria os dados
 * de quando o formulário abriu (ex: o status alterado pelo olho na listagem). A `key` recria o formulário
 * a cada navegação nova; o `router.refresh()` depois de salvar não muda o `bfcacheId`.
 */
export function GameForm(props: GameFormProps) {
  const { bfcacheId } = useRouter();
  return <GameFormContent key={bfcacheId} {...props} />;
}

function GameFormContent({
  mode,
  options,
  initialProduct,
  defaultReleaseDate = "2026-01-01",
}: GameFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<Category>(
    initialProduct?.category ?? Category.GAME,
  );
  const [title, setTitle] = useState(initialProduct?.title ?? "");
  const [slug, setSlug] = useState(initialProduct?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [baseProductId, setBaseProductId] = useState(
    initialProduct?.baseProductId ?? "",
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? "",
  );
  const [developer, setDeveloper] = useState(initialProduct?.developer ?? "");
  const [publisher, setPublisher] = useState(initialProduct?.publisher ?? "");
  const [genreIds, setGenreIds] = useState<string[]>(
    initialProduct?.genres.map((g) => g.id) ?? [],
  );
  const [genres, setGenres] = useState(options.genres);

  const [variants, setVariants] = useState<VariantDraft[]>(() => {
    if (initialProduct && initialProduct.variants.length > 0) {
      return initialProduct.variants.map((v) => ({
        key: v.id,
        id: v.id,
        platformId: v.platformId,
        priceText: v.price.toFixed(2).replace(".", ","),
        releaseDate: v.releaseDate,
        status: v.status,
        rawKeys: "",
        keyStats: v.keyStats,
      }));
    }
    const firstPlatform = options.platforms[0];
    return firstPlatform
      ? [{ ...newVariantDraft(firstPlatform.id, defaultReleaseDate), key: `new-${firstPlatform.id}` }]
      : [];
  });

  const [trailerInput, setTrailerInput] = useState(initialProduct?.trailerYoutubeId ?? "");
  const [requirementsEnabled, setRequirementsEnabled] = useState(
    Boolean(initialProduct?.systemRequirements),
  );
  const [requirements, setRequirements] = useState(() =>
    requirementsToDraft(initialProduct?.systemRequirements ?? null),
  );

  const [images, setImages] = useState<UploadedImageItem[]>(() => {
    const list: UploadedImageItem[] = [];
    if (initialProduct?.coverPath) {
      list.push({ path: initialProduct.coverPath, label: "Capa principal" });
    }
    for (const item of initialProduct?.gallery ?? []) {
      if (item.path !== initialProduct?.coverPath) {
        list.push({ path: item.path, label: "Galeria" });
      }
    }
    return list;
  });
  const [coverPath, setCoverPath] = useState<string | null>(
    initialProduct?.coverPath ?? null,
  );
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  const platformsWithRequirements = useMemo(
    () =>
      options.platforms.filter(
        (p) => p.hasSystemRequirements && variants.some((v) => v.platformId === p.id),
      ),
    [options.platforms, variants],
  );

  const previewPrice = variants.length
    ? Math.min(...variants.map((v) => parsePriceInput(v.priceText)))
    : 0;

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugEdited && mode === "create") {
      setSlug(slugify(value));
    }
  }

  function toggleGenre(id: string) {
    setGenreIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function addGenre(genre: { id: string; name: string }) {
    setGenres((prev) =>
      prev.some((g) => g.id === genre.id)
        ? prev
        : [...prev, genre].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    );
    setGenreIds((prev) => (prev.includes(genre.id) ? prev : [...prev, genre.id]));
  }

  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setFeedback(null);

    try {
      const uploaded: UploadedImageItem[] = [];

      for (const file of Array.from(files)) {
        const body = new FormData();
        body.append("file", file);

        const response = await fetch("/api/admin/upload", {
          method: "POST",
          body,
        });

        const data = (await response.json()) as {
          path?: string;
          originalName?: string;
          error?: string;
        };

        if (!response.ok || !data.path) {
          throw new Error(data.error ?? "Falha ao enviar imagem.");
        }

        uploaded.push({
          path: data.path,
          label: data.originalName ?? file.name,
        });
      }

      setImages((prev) => {
        const next = [...prev, ...uploaded];
        if (!coverPath && uploaded[0]) {
          setCoverPath(uploaded[0].path);
        }
        return next;
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Erro ao enviar imagem.",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;

    setImages((prev) => {
      if (prev.some((img) => img.path === trimmed)) return prev;
      return [...prev, { path: trimmed, label: "URL externa" }];
    });
    if (!coverPath) {
      setCoverPath(trimmed);
    }
    setImageUrlInput("");
  }

  function handleRemoveImage(targetPath: string) {
    setImages((prev) => {
      const next = prev.filter((img) => img.path !== targetPath);
      if (coverPath === targetPath) {
        setCoverPath(next[0]?.path ?? null);
      }
      return next;
    });
  }

  function handleAllocateKeys(variant: VariantDraft) {
    if (!variant.id) return;
    const variantId = variant.id;

    startTransition(async () => {
      setFeedback(null);
      const res = await allocateKeysBatchAction(variantId, variant.rawKeys);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.message });
        return;
      }

      setVariants((prev) =>
        prev.map((v) =>
          v.id === variantId
            ? {
                ...v,
                rawKeys: "",
                keyStats: {
                  reserved: v.keyStats?.reserved ?? 0,
                  sold: v.keyStats?.sold ?? 0,
                  available: res.totalAvailable,
                },
              }
            : v,
        ),
      );
      const duplicatesNote =
        res.duplicateKeys.length > 0
          ? ` (${res.duplicateKeys.length} duplicada(s) ignorada(s))`
          : "";
      setFeedback({
        type: "success",
        message: `${res.insertedCount} chave(s) alocada(s) no estoque${duplicatesNote}. Total disponível: ${res.totalAvailable}.`,
      });
      router.refresh();
    });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    if (variants.length === 0) {
      setFeedback({
        type: "error",
        message: "Adicione ao menos uma plataforma antes de salvar.",
      });
      return;
    }

    const trailerYoutubeId = trailerInput.trim() ? extractYoutubeId(trailerInput) : null;
    if (trailerInput.trim() && !trailerYoutubeId) {
      setFeedback({ type: "error", message: "O link do trailer não é um vídeo do YouTube válido." });
      return;
    }

    const activeCover = coverPath ?? images[0]?.path ?? null;
    const gallery = images
      .filter((img) => img.path !== activeCover)
      .map((img, index) => ({ path: img.path, position: index }));

    const payload: SaveGameInput = {
      category,
      title,
      slug,
      description,
      developer: developer || null,
      publisher: publisher || null,
      coverPath: activeCover,
      trailerYoutubeId,
      // Sem plataforma que exiba requisitos, não há onde mostrá-los: grava vazio.
      systemRequirements:
        requirementsEnabled && platformsWithRequirements.length > 0
          ? draftToRequirements(requirements)
          : null,
      baseProductId: category === Category.GAME ? null : baseProductId || null,
      genreIds,
      gallery,
      variants: variants.map((v) => ({
        id: v.id,
        platformId: v.platformId,
        price: parsePriceInput(v.priceText),
        status: v.status,
        releaseDate: v.releaseDate,
        rawKeys: v.id ? undefined : v.rawKeys,
      })),
    };

    startTransition(async () => {
      if (mode === "create") {
        const res = await createAdminGameAction(payload);
        if (!res.ok) {
          setFeedback({ type: "error", message: res.message });
          setFieldErrors(res.fieldErrors ?? {});
          return;
        }
        router.push(`/admin/games/${res.slug}/edit`);
        router.refresh();
        return;
      }

      if (!initialProduct) return;

      const res = await updateAdminGameAction(initialProduct.slug, payload);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.message });
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }

      setVariants((prev) =>
        prev.map((v) => {
          const created = res.createdVariants.find((c) => c.platformId === v.platformId);
          return v.id || !created
            ? v
            : {
                ...v,
                id: created.id,
                rawKeys: "",
                keyStats: { available: created.availableKeys, reserved: 0, sold: 0 },
              };
        }),
      );
      setFeedback({
        type: "success",
        message: "Alterações salvas com sucesso!",
      });
      if (res.slug !== initialProduct.slug) {
        router.push(`/admin/games/${res.slug}/edit`);
      } else {
        router.refresh();
      }
    });
  }

  const previewCover = coverPath ?? images[0]?.path ?? "/globe.svg";
  const isPublished = variants.some((v) => v.status === ProductStatus.PUBLISHED);

  return (
    <form className={styles.contentArea} onSubmit={handleSubmit}>
      {feedback && (
        <div
          className={
            feedback.type === "success"
              ? styles.notificationBanner
              : styles.errorBanner
          }
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Cabeçalho */}
      <div className={styles.sectionHeader}>
        <div className={styles.headerTextGroup}>
          <span className={styles.sectionBadge}>
            CATÁLOGO / {mode === "create" ? "NOVO JOGO" : "EDITAR JOGO"}
          </span>
          <h1 className={styles.sectionTitle}>
            {mode === "create"
              ? "Cadastro de Jogo"
              : `Editar: ${initialProduct?.title}`}
          </h1>
          <p className={styles.sectionSubtitle}>
            Configure informações, plataformas, preço, imagens, trailer, requisitos e chaves no estoque.
          </p>
        </div>
      </div>

      {options.platforms.length === 0 && (
        <div className={styles.errorBanner}>
          <AlertCircle size={16} />
          <span>
            Nenhuma plataforma cadastrada no banco. Execute o seed (`npx prisma db seed`) antes de cadastrar jogos.
          </span>
        </div>
      )}

      {/* Layout em 2 Colunas */}
      <div className={styles.gamesLayout}>
        {/* Coluna da Esquerda */}
        <div className={styles.formColumn}>
          {/* 1. Informações do jogo */}
          <div className={styles.formCard}>
            <div className={styles.cardHeaderWithBadge}>
              <h3 className={styles.cardTitleH3}>Informações do jogo</h3>
              <span className={styles.draftBadge}>
                {isPublished ? "PUBLICADO" : "RASCUNHO"}
              </span>
            </div>

            <div className={styles.row2}>
              <div className={styles.inputGroup}>
                <label htmlFor="game-title" className={styles.inputLabel}>
                  Título do jogo *
                </label>
                <input
                  id="game-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Ex: Elden Ring"
                  className={styles.inputField}
                />
                {fieldErrors.title && (
                  <span className={styles.fieldError}>{fieldErrors.title}</span>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="game-slug" className={styles.inputLabel}>
                  Slug (URL amigável)
                </label>
                <input
                  id="game-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="elden-ring"
                  className={styles.inputField}
                />
                {fieldErrors.slug && (
                  <span className={styles.fieldError}>{fieldErrors.slug}</span>
                )}
              </div>
            </div>

            <div className={styles.row2}>
              <div className={styles.inputGroup}>
                <label htmlFor="game-category" className={styles.inputLabel}>
                  Categoria do produto
                </label>
                <select
                  id="game-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className={styles.inputField}
                >
                  <option value={Category.GAME}>Jogo Base (GAME)</option>
                  <option value={Category.DLC}>Expansão / DLC</option>
                  <option value={Category.SPECIAL_EDITION}>
                    Edição Especial
                  </option>
                </select>
              </div>

              {category !== Category.GAME && (
                <div className={styles.inputGroup}>
                  <label htmlFor="base-product" className={styles.inputLabel}>
                    Jogo base *
                  </label>
                  <select
                    id="base-product"
                    required
                    value={baseProductId}
                    onChange={(e) => setBaseProductId(e.target.value)}
                    className={styles.inputField}
                  >
                    <option value="">Selecione o jogo base</option>
                    {options.baseGames
                      .filter((g) => g.id !== initialProduct?.id)
                      .map((base) => (
                        <option key={base.id} value={base.id}>
                          {base.title}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="game-desc" className={styles.inputLabel}>
                Descrição *
              </label>
              <textarea
                id="game-desc"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Sinopse e principais detalhes do jogo..."
                className={`${styles.inputField} ${styles.textareaField}`}
              />
              {fieldErrors.description && (
                <span className={styles.fieldError}>
                  {fieldErrors.description}
                </span>
              )}
            </div>

            <div className={styles.row2}>
              <div className={styles.inputGroup}>
                <label htmlFor="game-dev" className={styles.inputLabel}>
                  Desenvolvedora
                </label>
                <input
                  id="game-dev"
                  type="text"
                  value={developer}
                  onChange={(e) => setDeveloper(e.target.value)}
                  placeholder="Ex: FromSoftware"
                  className={styles.inputField}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="game-pub" className={styles.inputLabel}>
                  Publicadora
                </label>
                <input
                  id="game-pub"
                  type="text"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="Ex: Bandai Namco"
                  className={styles.inputField}
                />
              </div>
            </div>

            <GenrePicker
              genres={genres}
              selectedIds={genreIds}
              onToggle={toggleGenre}
              onAdd={addGenre}
            />
          </div>

          {/* 2. Plataformas, preço e chaves */}
          <VariantsEditor
            variants={variants}
            onChange={setVariants}
            platforms={options.platforms}
            defaultReleaseDate={defaultReleaseDate}
            fieldErrors={fieldErrors}
            isPending={isPending}
            onAllocateKeys={handleAllocateKeys}
          />

          {/* 3. Upload de Imagens (Capa / Banner e Galeria) */}
          <div className={styles.formCard}>
            <h3 className={styles.cardTitleH3}>
              Imagens do produto (Banner / Capa e Galeria)
            </h3>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={(e) => void uploadFiles(e.target.files)}
            />

            <div
              className={styles.dropzone}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void uploadFiles(e.dataTransfer.files);
              }}
            >
              <ImagePlus size={36} className={styles.dropzoneIcon} />
              <span className={styles.dropzoneTitle}>
                {isUploading
                  ? "Enviando imagem..."
                  : "Arraste suas imagens aqui"}
              </span>
              <span className={styles.dropzoneNote}>
                JPG, PNG ou WebP · Até 5 MB por arquivo
              </span>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className={styles.selectFilesBtn}
              >
                Selecionar arquivos
              </button>
            </div>

            <div className={styles.urlImportRow}>
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Ou cole uma URL https:// ou caminho /uploads/..."
                className={styles.inputField}
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className={styles.secondarySmallBtn}
              >
                Adicionar URL
              </button>
            </div>

            {images.length > 0 && (
              <div className={styles.uploadedFileList}>
                {images.map((item) => {
                  const isCover =
                    (coverPath ?? images[0]?.path) === item.path;
                  return (
                    <div key={item.path} className={styles.uploadedFileItem}>
                      <div className={styles.uploadedFileLeft}>
                        <Image
                          src={item.path}
                          alt={item.label}
                          width={44}
                          height={32}
                          unoptimized
                          className={styles.uploadedFileThumb}
                        />
                        <div className={styles.uploadedFileInfo}>
                          <span className={styles.uploadedFileName} title={item.label}>
                            {item.label}
                          </span>
                          <span className={styles.uploadedFileMeta} title={item.path}>
                            {item.path}
                          </span>
                        </div>
                      </div>

                      <div className={styles.imageActionGroup}>
                        {isCover ? (
                          <span className={styles.coverBadgeTag}>
                            CAPA PRINCIPAL
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCoverPath(item.path)}
                            className={styles.secondarySmallBtn}
                            title="Definir como capa principal"
                          >
                            <Star size={12} /> Definir capa
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleRemoveImage(item.path)}
                          className={styles.deleteFileBtn}
                          aria-label={`Remover ${item.label}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4. Trailer */}
          <TrailerField
            value={trailerInput}
            onChange={setTrailerInput}
            error={fieldErrors.trailerYoutubeId}
          />

          {/* 5. Requisitos de sistema (só para plataformas que os exibem, ex: PC) */}
          {platformsWithRequirements.length > 0 && (
            <SystemRequirementsField
              enabled={requirementsEnabled}
              onEnabledChange={setRequirementsEnabled}
              value={requirements}
              onChange={setRequirements}
              platformNames={platformsWithRequirements.map((p) => p.name)}
              fieldErrors={fieldErrors}
            />
          )}

          {/* Barra de Ações */}
          <div className={styles.formActionBar}>
            <Link href="/admin/games" className={styles.cancelActionBtn}>
              Voltar ao catálogo
            </Link>

            <div className={styles.actionRightButtons}>
              <button
                type="submit"
                disabled={isPending || isUploading || options.platforms.length === 0}
                className={styles.publishActionBtn}
              >
                {mode === "create" ? <Plus size={16} /> : <Save size={16} />}
                <span>
                  {isPending
                    ? "Salvando..."
                    : mode === "create"
                      ? "Cadastrar jogo"
                      : "Salvar alterações"}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Coluna da Direita: Prévia do Card */}
        <div className={styles.previewColumn}>
          <div className={styles.previewWrapperCard}>
            <h3 className={styles.previewHeaderTitle}>Prévia do card</h3>
            <span className={styles.previewHeaderNote}>
              Assim o jogo aparecerá no catálogo
            </span>

            <div className={styles.livePreviewCard}>
              <div className={styles.livePreviewBanner}>
                <Image
                  src={previewCover}
                  alt={title || "Prévia do jogo"}
                  fill
                  unoptimized
                  className={styles.livePreviewImg}
                />
                <span className={styles.livePreviewPlatform}>Plataforma</span>
              </div>

              <div className={styles.livePreviewBody}>
                <h4 className={styles.livePreviewTitle}>
                  {title || "Título do jogo"}
                </h4>
                <span className={styles.livePreviewSub}>
                  {developer || "KeyStation"} · Chave digital
                </span>

                <div className={styles.livePreviewPriceRow}>
                  <span className={styles.livePreviewPrice}>
                    {variants.length > 1 && "A partir de "}
                    {formatReais(previewPrice)}
                  </span>
                  <div className={styles.livePreviewCartBtn}>
                    <ShoppingCart size={16} />
                  </div>
                </div>
              </div>
            </div>

            <span className={styles.notPublishedBadge}>
              {isPublished ? "PUBLICADO" : "NÃO PUBLICADO"}
            </span>
          </div>

          <div className={styles.checklistCard}>
            <Info size={22} className={styles.checklistIcon} />
            <div className={styles.checklistBody}>
              <h4 className={styles.checklistTitle}>Checklist de publicação</h4>
              <p className={styles.checklistText}>
                Defina uma capa nítida, informe o preço e aloque as chaves no
                estoque para que o produto apareça como disponível aos clientes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
