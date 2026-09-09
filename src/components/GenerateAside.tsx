/**
 * The column beside the layout picker.
 *
 * This screen is the first one on the way to spending a credit, and the question
 * people arrive with is not "which page do I like" — it is "what is about to
 * happen, and when does this cost me something". So the steps are in order, and
 * the one that costs a credit is named as the one that costs a credit.
 *
 * The frame, the video and why it is self-hosted live in `PageAside`.
 */
import { PageAside, type AsideStep } from './PageAside';

/** The steps, in the order they happen. The last one is the one that costs. */
const STEPS: AsideStep[] = (['one', 'two', 'three', 'four'] as const).map((step) => ({
  title: `generate.step.${step}`,
  detail: `generate.step.${step}.detail`,
}));

export function GenerateAside() {
  return <PageAside title="generate.howItWorks" steps={STEPS} note="generate.creditNote" />;
}
