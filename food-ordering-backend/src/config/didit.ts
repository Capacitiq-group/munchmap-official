// Two Didit workflows, created once in the Didit console:
// - a KYC-typed workflow for sole traders (ID + liveness + face match)
// - a KYB-typed workflow for registered businesses (company registry +
//   key people/UBOs, usually with a linked KYC for the main director)
export const getDiditWorkflowId = (
  traderType: "sole_trader" | "registered_business"
): string | undefined =>
  traderType === "registered_business"
    ? process.env.DIDIT_WORKFLOW_ID_KYB
    : process.env.DIDIT_WORKFLOW_ID_KYC;
