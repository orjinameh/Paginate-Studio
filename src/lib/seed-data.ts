import seed from "../../data/seed.json";
import type {
  CapturedFixtures,
  Diagnostic,
  TemplateView,
  Variant,
  Verdict,
} from "./types";

interface SeedTemplate extends Omit<TemplateView, "id"> {
  _id: string;
}

interface SeedFile {
  templates: SeedTemplate[];
  cannedAudit: {
    templateId: string;
    lineCount: number;
    variant: Variant;
    assumedRowHeightPt: number;
    usableHeightPt: number;
    requiredHeightPt: number;
    verdict: Verdict;
    diagnostics: Diagnostic[];
  };
  captured: CapturedFixtures;
}

const data = seed as unknown as SeedFile;

/** JSON keys are `_id`; the app speaks `id` everywhere else. */
export const seedTemplates: TemplateView[] = data.templates.map(({ _id, ...rest }) => ({
  id: _id,
  ...rest,
}));

export const cannedAudit = data.cannedAudit;
export const captured: CapturedFixtures = data.captured;

export function seedTemplateById(id: string): TemplateView | undefined {
  return seedTemplates.find((template) => template.id === id);
}

export function seedTemplateBySlug(slug: string): TemplateView | undefined {
  return seedTemplates.find((template) => template.slug === slug);
}

export const BROKEN_SLUG = "invoice_broken";
export const PAGINATED_SLUG = "invoice_paginated";

export function defaultTemplates() {
  return {
    broken: seedTemplateBySlug(BROKEN_SLUG) ?? seedTemplates[0],
    paginated: seedTemplateBySlug(PAGINATED_SLUG) ?? seedTemplates[1] ?? seedTemplates[0],
  };
}
