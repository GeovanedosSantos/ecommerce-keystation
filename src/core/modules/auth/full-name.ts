/** Divide "Nome Sobrenome Composto" nas colunas `firstName` e `lastName` (até 100 caracteres cada). */
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const [first = "", ...rest] = fullName.trim().split(/\s+/);
  return {
    firstName: first.slice(0, 100),
    lastName: rest.join(" ").slice(0, 100),
  };
}
