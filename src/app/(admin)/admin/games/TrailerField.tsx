"use client";

import { extractYoutubeId } from "@/utils/formatter/youtube";
import styles from "../admin.module.css";

type TrailerFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export function TrailerField({ value, onChange, error }: TrailerFieldProps) {
  const videoId = value.trim() ? extractYoutubeId(value) : null;
  const invalid = value.trim() !== "" && !videoId;

  return (
    <div className={styles.formCard}>
      <h3 className={styles.cardTitleH3}>Trailer do YouTube</h3>

      <div className={styles.inputGroup}>
        <label htmlFor="game-trailer" className={styles.inputLabel}>
          Link ou ID do vídeo
        </label>
        <input
          id="game-trailer"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          className={styles.inputField}
        />
        {invalid && (
          <span className={styles.fieldError}>
            Não foi possível reconhecer o vídeo. Cole um link do YouTube ou o ID de 11 caracteres.
          </span>
        )}
        {error && <span className={styles.fieldError}>{error}</span>}
        {videoId && <span className={styles.compatNote}>ID do vídeo: {videoId}</span>}
      </div>

      {videoId && (
        <div className={styles.trailerPreview}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title="Prévia do trailer"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
}
