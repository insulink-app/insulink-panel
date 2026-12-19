import type { AxiosError } from "axios";
import client from "../client";

// /ai/decisions/find/ -> { success, decisions: [...] }. One row per judgement an
// AI model gave the user: `kind` is `meal_estimate` or `settings_review`, `at`
// and `decided_at` are epoch MILLISECONDS, `advice` is everything the model
// said (for a photo estimate with every run), and `outcome` with `applied` is
// what the app reported it did with it, null until it reports.
export interface AiDecision {
  id: string;
  at: number;
  kind: string;
  model: string | null;
  prompt_version: string | null;
  advice: Record<string, unknown>;
  outcome: string | null;
  applied: Record<string, unknown> | null;
  decided_at: number | null;
}

/**
 * The log, or an empty one from an api that predates it: a self-hosted api
 * without the endpoint answers 404, and that must not fail a whole export.
 * Any other failure is still a failure.
 */
const decisions = () =>
  client
    .get<{ success: boolean; decisions?: AiDecision[] }>({ url: "/ai/decisions/find/" })
    .then((res) => res.decisions ?? [])
    .catch((failure: AxiosError) => {
      if (failure?.response?.status === 404) {
        return [] as AiDecision[];
      }
      throw failure;
    });

export default { decisions };
