import { z } from "zod";
import { stripAccents } from "@/utils/formatter/strip-accents";

export const createGenreSchema = z.strictObject({
    name: z
        .string()
        .trim()
        .min(1, "Informe o nome do gênero")
        .max(100)
        // A unicidade compara só letras e números: um nome só de símbolos não teria como ser comparado.
        .refine(
            (name) => /[a-z0-9]/i.test(stripAccents(name)),
            "O nome do gênero precisa ter ao menos uma letra ou número",
        ),
});

export type CreateGenreInput = z.infer<typeof createGenreSchema>;
