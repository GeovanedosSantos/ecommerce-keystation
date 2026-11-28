"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { createGenreAction } from "./actions";
import styles from "../admin.module.css";

type Genre = { id: string; name: string };

type GenrePickerProps = {
  genres: Genre[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  /** Chamado com o gênero criado (ou o já existente com o mesmo nome) para selecioná-lo. */
  onAdd: (genre: Genre) => void;
};

export function GenrePicker({ genres, selectedIds, onToggle, onAdd }: GenrePickerProps) {
  const [newName, setNewName] = useState("");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate() {
    const name = newName.trim();
    if (!name) return;

    startTransition(async () => {
      const res = await createGenreAction(name);
      if (!res.ok) {
        setMessage({ error: true, text: res.message });
        return;
      }
      onAdd(res.genre);
      setNewName("");
      setMessage(
        res.existed
          ? { error: false, text: `"${res.genre.name}" já existia e foi selecionado.` }
          : null,
      );
    });
  }

  return (
    <div className={styles.inputGroup}>
      <span className={styles.inputLabel}>Gêneros</span>
      <div className={styles.genreChips}>
        {genres.map((genre) => {
          const selected = selectedIds.includes(genre.id);
          return (
            <button
              key={genre.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(genre.id)}
              className={`${styles.genreChip} ${selected ? styles.genreChipSelected : ""}`}
            >
              {genre.name}
            </button>
          );
        })}
        {genres.length === 0 && (
          <span className={styles.compatNote}>Nenhum gênero cadastrado ainda.</span>
        )}
      </div>

      <div className={styles.urlImportRow}>
        <input
          type="text"
          value={newName}
          maxLength={100}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            // Enter aqui cria o gênero em vez de enviar o formulário do jogo.
            if (e.key === "Enter") {
              e.preventDefault();
              handleCreate();
            }
          }}
          placeholder="Novo gênero (ex: Roguelike)"
          aria-label="Nome do novo gênero"
          className={styles.inputField}
        />
        <button
          type="button"
          onClick={handleCreate}
          disabled={isPending || !newName.trim()}
          className={styles.secondarySmallBtn}
        >
          <Plus size={12} /> {isPending ? "Criando..." : "Criar gênero"}
        </button>
      </div>
      {message && (
        <span className={message.error ? styles.fieldError : styles.compatNote}>{message.text}</span>
      )}
    </div>
  );
}
