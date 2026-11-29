"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  KeyRound,
  ShieldCheck,
  ArrowRight,
  Headphones,
  Lock,
  Eye,
  Copy,
  Check,
} from "lucide-react";
import { PageContainer } from "@/components/ui/PageContainer/PageContainer";
import type { AccountProfile } from "@/core/modules/account/service";
import type { UserKey } from "@/core/modules/order/history.service";
import { AccountSidebar } from "../AccountSidebar";
import { revealKeyAction } from "./actions";
import styles from "./vault.module.css";

type TabFilter = "all" | "hidden" | "revealed";

// Fuso fixo: o mesmo texto no servidor e no navegador.
const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Sao_Paulo",
});

interface VaultKeyCardProps {
  item: UserKey;
  onRevealed: (id: string, keyCode: string) => void;
}

function VaultKeyCard({ item, onRevealed }: VaultKeyCardProps) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleReveal() {
    setError(null);
    startTransition(async () => {
      const result = await revealKeyAction(item.id);
      if (result.ok) {
        onRevealed(item.id, result.keyCode);
      } else {
        setError(result.message);
      }
    });
  }

  async function handleCopy() {
    if (!item.keyCode) return;
    try {
      await navigator.clipboard.writeText(item.keyCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Não foi possível copiar. Selecione o código e copie manualmente.");
    }
  }

  return (
    <div className={styles.gameCard}>
      <div className={styles.cardBanner}>
        <Image
          src={item.coverPath ?? "/globe.svg"}
          alt={item.title}
          fill
          sizes="(max-width: 960px) 100vw, 50vw"
          className={styles.bannerImg}
        />
        <div className={styles.bannerOverlay} />

        {item.revealed ? (
          <span className={styles.badgeRevealed}>CHAVE REVELADA</span>
        ) : (
          <span className={styles.badgeProtected}>
            <span className={styles.badgeProtectedDot} />
            CHAVE PROTEGIDA
          </span>
        )}

        <span className={styles.badgePlatform}>{item.platform}</span>
      </div>

      <div className={styles.cardBody}>
        <div className={styles.gameHeader}>
          <h3 className={styles.gameTitle}>
            <Link href={`/products/${item.slug}`} className={styles.gameTitleLink}>
              {item.title}
            </Link>
          </h3>
          <div className={styles.gameMeta}>
            <div>
              Comprado em {dateFormatter.format(new Date(item.purchasedAt))} · Pedido {item.orderNumber}
            </div>
            <div>Plataforma: {item.platform}</div>
          </div>
        </div>

        <div className={styles.keySection}>
          <span className={styles.keyLabel}>
            {item.revealed ? "CÓDIGO DE ATIVAÇÃO" : "SUA CHAVE ESTÁ OCULTA"}
          </span>

          {item.revealed ? (
            <div className={styles.keyBoxRevealed}>
              <span className={styles.revealedCode}>{item.keyCode}</span>
            </div>
          ) : (
            <div className={styles.keyBoxHidden}>
              <Lock size={16} />
              <span className={styles.hiddenDots}>•••••-•••••-•••••</span>
            </div>
          )}

          {item.revealed ? (
            <div className={styles.actionsRow}>
              <button
                type="button"
                className={styles.copyBtn}
                onClick={handleCopy}
                aria-label={`Copiar chave de ${item.title}`}
              >
                <Copy size={16} />
                <span>Copiar</span>
              </button>

              {copied && (
                <span className={styles.copyFeedback} role="status">
                  <Check size={16} />
                  <span>Copiado!</span>
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              className={styles.revealBtn}
              onClick={handleReveal}
              disabled={isPending}
              aria-label={`Revelar chave de ${item.title}`}
            >
              <Eye size={18} />
              <span>{isPending ? "Revelando..." : "Revelar Chave"}</span>
            </button>
          )}

          {error && (
            <p className={styles.keyError} role="alert">
              {error}
            </p>
          )}

          <p className={styles.keyNote}>
            {item.revealed
              ? "Ative o código na plataforma indicada. Não compartilhe a chave com ninguém."
              : "Revele somente quando for ativar o jogo. Não compartilhe o código."}
          </p>
        </div>
      </div>
    </div>
  );
}

export function VaultMyKeys({ profile, keys }: { profile: AccountProfile; keys: UserKey[] }) {
  // Só os códigos revelados agora ficam no estado. A lista vem sempre das props: com cacheComponents
  // o Next guarda o estado da página ao navegar (<Activity>), e uma cópia em useState não veria o
  // reembolso que tirou a chave do cofre.
  const [revealedCodes, setRevealedCodes] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<TabFilter>("all");

  const items = keys.map((key) => {
    const keyCode = revealedCodes[key.id];
    return keyCode ? { ...key, revealed: true, keyCode } : key;
  });

  function handleRevealed(id: string, keyCode: string) {
    setRevealedCodes((prev) => ({ ...prev, [id]: keyCode }));
  }

  const totalKeys = items.length;
  const revealedCount = items.filter((k) => k.revealed).length;
  const hiddenCount = totalKeys - revealedCount;

  const filteredKeys = items.filter((key) => {
    if (activeTab === "hidden") return !key.revealed;
    if (activeTab === "revealed") return key.revealed;
    return true;
  });

  return (
    <PageContainer>
      <div className={styles.vaultPage}>
        {/* Breadcrumb */}
        <nav aria-label="Navegação estrutural" className={styles.breadcrumb}>
          <Link href="/">Início</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <Link href="/account">Minha conta</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Minhas Chaves</span>
        </nav>

        {/* Badge e Cabeçalho */}
        <div className={styles.headerBlock}>
          <span className={styles.badgeTop}>SEU COFRE DIGITAL</span>
          <h1 className={styles.title}>Minhas Chaves</h1>
          <p className={styles.subtitle}>
            Seus jogos, protegidos e prontos para a próxima aventura.
          </p>
        </div>

        {/* Grid Principal (2 Colunas) */}
        <div className={styles.grid}>
          <AccountSidebar profile={profile} active="vault" />

          {/* Coluna da Direita: Painel do Cofre */}
          <main className={styles.mainPanel}>
            {/* Linha de Estatísticas */}
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{totalKeys}</span>
                <span className={styles.statLabel}>Jogos adquiridos</span>
              </div>

              <div className={styles.statCard}>
                <span className={styles.statValue}>{hiddenCount}</span>
                <span className={styles.statLabel}>
                  {hiddenCount === 1 ? "Chave oculta" : "Chaves ocultas"}
                </span>
              </div>

              <div className={styles.statCard}>
                <span className={styles.statValue}>{revealedCount}</span>
                <span className={styles.statLabel}>
                  {revealedCount === 1 ? "Chave revelada" : "Chaves reveladas"}
                </span>
              </div>
            </div>

            {/* Card de Aviso / Antes de Revelar */}
            <div className={styles.alertCard}>
              <ShieldCheck size={22} className={styles.alertIcon} />
              <div className={styles.alertBody}>
                <h3 className={styles.alertTitle}>Antes de revelar sua chave</h3>
                <p className={styles.alertText}>
                  Confira a conta da plataforma (Steam, PlayStation, Xbox...) e a região de ativação. Visualizar ou ativar
                  um código pode afetar a análise de devolução, sem eliminar
                  automaticamente seus direitos legais.
                </p>
              </div>
            </div>

            {/* Barra de Filtros e Link do Guia da Steam */}
            <div className={styles.filterBar}>
              <div className={styles.filterTabs} role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "all"}
                  className={`${styles.filterTab} ${
                    activeTab === "all" ? styles.filterTabActive : ""
                  }`}
                  onClick={() => setActiveTab("all")}
                >
                  Todos ({totalKeys})
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "hidden"}
                  className={`${styles.filterTab} ${
                    activeTab === "hidden" ? styles.filterTabActive : ""
                  }`}
                  onClick={() => setActiveTab("hidden")}
                >
                  Ocultas ({hiddenCount})
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "revealed"}
                  className={`${styles.filterTab} ${
                    activeTab === "revealed" ? styles.filterTabActive : ""
                  }`}
                  onClick={() => setActiveTab("revealed")}
                >
                  Reveladas ({revealedCount})
                </button>
              </div>

              <Link href="/help/steam-guide" className={styles.steamGuideLink}>
                <span>Como ativar na Steam</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            {/* Grid dos Cards de Jogos */}
            {totalKeys === 0 ? (
              <div className={styles.emptyState}>
                <KeyRound size={36} />
                <p>Você ainda não tem chaves. Elas aparecem aqui assim que o pagamento é aprovado.</p>
                <Link href="/catalog" className={styles.supportBtn}>
                  Explorar o catálogo
                </Link>
              </div>
            ) : filteredKeys.length === 0 ? (
              <p className={styles.emptyFilter}>
                {activeTab === "hidden" ? "Nenhuma chave oculta." : "Nenhuma chave revelada ainda."}
              </p>
            ) : (
              <div className={styles.keysGrid}>
                {filteredKeys.map((item) => (
                  <VaultKeyCard key={item.id} item={item} onRevealed={handleRevealed} />
                ))}
              </div>
            )}

            {/* Card de Suporte / Problema na Ativação */}
            <div className={styles.supportCard}>
              <div className={styles.supportLeft}>
                <h4 className={styles.supportTitle}>Problema com a ativação?</h4>
                <p className={styles.supportDesc}>
                  Envie o número do pedido e a mensagem de erro, sem expor a chave.
                </p>
              </div>

              <Link href="/support" className={styles.supportBtn}>
                <Headphones size={18} />
                <span>Falar com o suporte</span>
              </Link>
            </div>

          </main>
        </div>
      </div>
    </PageContainer>
  );
}
