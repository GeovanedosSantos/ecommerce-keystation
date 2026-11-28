/** Dados demonstrativos da seção de tickets do admin (ainda sem integração com o banco). */
export type MockTicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING_CUSTOMER" | "CLOSED";

export type MockTicket = {
  number: string;
  subject: string;
  customer: string;
  category: string;
  status: MockTicketStatus;
  createdAt: string;
};

export const MOCK_TICKETS: MockTicket[] = [
  { number: "TK-1042", subject: "Chave da Steam já resgatada", customer: "Rafael Costa", category: "Chave inválida", status: "OPEN", createdAt: "2026-11-27T14:12:00Z" },
  { number: "TK-1041", subject: "Pix pago e pedido ainda pendente", customer: "Juliana Alves", category: "Pagamento", status: "IN_PROGRESS", createdAt: "2026-11-27T10:40:00Z" },
  { number: "TK-1040", subject: "Pedido de reembolso do Elden Ring", customer: "Marcos Lima", category: "Reembolso", status: "WAITING_CUSTOMER", createdAt: "2026-11-26T18:05:00Z" },
  { number: "TK-1039", subject: "Como ativar a chave no Xbox?", customer: "Bianca Souza", category: "Dúvida de resgate", status: "CLOSED", createdAt: "2026-11-25T09:22:00Z" },
  { number: "TK-1038", subject: "Cupom BLACKFRIDAY não aplicou", customer: "Pedro Henrique", category: "Cupom", status: "OPEN", createdAt: "2026-11-25T08:51:00Z" },
  { number: "TK-1037", subject: "Não consigo revelar a chave", customer: "Larissa Mendes", category: "Chave inválida", status: "IN_PROGRESS", createdAt: "2026-11-24T21:30:00Z" },
  { number: "TK-1036", subject: "Alterar e-mail da conta", customer: "Thiago Rocha", category: "Conta", status: "CLOSED", createdAt: "2026-11-23T16:14:00Z" },
];
