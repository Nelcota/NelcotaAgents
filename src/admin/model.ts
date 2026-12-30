import { z } from "zod";

import { MAX_EMAIL } from "../auth/credentials";
import type { Directory } from "./directory.server";

export const PAGE_SIZE = 25;
export const directoryQuery = z.strictObject({
  situacao: z
    .enum(["pendentes", "bloqueados", "administradores", "conectados", "confirmados", "consumo"])
    .optional(),
  busca: z.string().trim().max(MAX_EMAIL).optional(),
  pagina: z.number().int().min(1).max(1000000).optional(),
});
export const userAction = z.strictObject({
  userId: z.string().min(1).max(128),
  action: z.enum(["block", "unblock", "revoke"]),
});
export type DirectoryQuery = z.infer<typeof directoryQuery>;
export type UserAction = z.infer<typeof userAction>;
export type { Directory };
export type Member = Directory["rows"][number];

export const periods = [7, 14, 30] as const;
export const reportSections = ["admin", "execucoes", "auditoria"] as const;
export const reportQuery = z.strictObject({
  aba: z.enum(reportSections),
  periodo: z.literal(periods),
  resultado: z.enum(["done", "running", "failed"]).optional(),
  origem: z.enum(["manual", "agendada"]).optional(),
  evento: userAction.shape.action.optional(),
  pagina: directoryQuery.shape.pagina,
});
export type ReportQuery = z.infer<typeof reportQuery>;
export type AdminQuery = ReportQuery | DirectoryQuery;

export function isReport(section?: string): section is ReportQuery["aba"] {
  return reportSections.some((key) => key === section);
}
