import { z } from "zod";

const objectId = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Template id must be a 24-character hex id");

export const lineCountSchema = z
  .number()
  .int()
  .refine((value) => value === 8 || value === 12 || value === 14, {
    message: "Line count must be one of 8, 12 or 14",
  });

export const preflightSchema = z.object({
  templateId: objectId,
  lineCount: lineCountSchema,
});

export const renderSchema = z.object({
  templateId: objectId,
  lineCount: lineCountSchema,
  variant: z.enum(["before", "after"], {
    message: "Variant must be before or after",
  }),
});

export const saveTemplateSchema = z.object({
  slug: z.enum(["invoice_broken", "invoice_paginated"]),
});

export const artifactIdSchema = z
  .string()
  .regex(/^[a-zA-Z0-9_-]+$/, "Artifact id contains unsupported characters")
  .max(120);

export type PreflightInput = z.infer<typeof preflightSchema>;
export type RenderInput = z.infer<typeof renderSchema>;
export type SaveTemplateInput = z.infer<typeof saveTemplateSchema>;

/** Turn a Zod failure into a short, useful message for HTTP/Actions. */
export function zodMessage(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
    .join(" · ");
}
