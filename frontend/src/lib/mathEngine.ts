/**
 * Client-Side Deterministic Math Engine
 * Guarantees <1ms execution for 60 FPS slider updates without network lag.
 */

export interface ContractParams {
  V: number;         // Total contract value ($)
  r: number;         // Daily penalty rate (e.g. 0.05 / 7)
  t_grace: number;   // Cure or grace period (days)
  L_cap: number;     // Liability cap ($). 0 = Uncapped
  W_unpaid: number;  // Work-in-progress value ($)
  P_sla: number;     // SLA penalty ($)
}

export interface SimulationInputs {
  delayDays: number;
  scopeCreepPct: number; // 0.0 to 0.5
  slaBreach: boolean;
}

/**
 * Pre-Negotiation Worst-Case Exposure (Red Line)
 */
export function calculateWorstCaseExposure(
  params: ContractParams,
  inputs: SimulationInputs
): number {
  const effectiveDelay = Math.max(0, inputs.delayDays - params.t_grace);
  const delayPenalties = params.V * params.r * effectiveDelay;
  const scopeLoss = params.W_unpaid * (1.0 + inputs.scopeCreepPct);
  const slaPenalty = inputs.slaBreach ? params.P_sla : 0;
  const grossExposure = scopeLoss + delayPenalties + slaPenalty;

  if (params.L_cap <= 0) {
    return Math.round(grossExposure);
  }
  return Math.round(Math.min(params.L_cap, grossExposure));
}

/**
 * PactArena Redlined Capped Exposure (Green Line)
 * Exact Arbiter protection rules:
 * - 10-day mutual cure window
 * - 0.5% weekly capped liquidated damages
 * - 1.0x contract value aggregate liability cap
 * - Scope creep capped by change order procedure
 */
export function calculateRedlinedExposure(
  params: ContractParams,
  inputs: SimulationInputs
): number {
  const redlineGrace = Math.max(10, params.t_grace);
  const redlineRate = Math.min(0.005 / 7.0, params.r);
  const effectiveDelay = Math.max(0, inputs.delayDays - redlineGrace);
  const redlinePenalty = Math.min(params.V * 0.05, params.V * redlineRate * effectiveDelay);
  const redlineScopeLoss = params.W_unpaid * (1.0 + inputs.scopeCreepPct * 0.3);
  const redlineSlaPenalty = inputs.slaBreach ? params.P_sla * 0.3 : 0;
  const redlineCap = params.L_cap > 0 ? Math.min(params.L_cap, params.V * 1.0) : params.V * 1.0;

  return Math.round(Math.min(redlineCap, redlineScopeLoss + redlinePenalty + redlineSlaPenalty));
}

/**
 * Generates synchronized dual-curve series (0 to 60 days, step 5)
 * for 60 FPS Recharts rendering with Crimson Red and Emerald Green lines.
 */
export function generateDualExposureSeries(
  params: ContractParams,
  inputs: SimulationInputs
) {
  const series = [];

  for (let d = 0; d <= 60; d += 5) {
    const stepInput: SimulationInputs = { ...inputs, delayDays: d };
    const origExp = calculateWorstCaseExposure(params, stepInput);
    const redExp = calculateRedlinedExposure(params, stepInput);
    const savings = Math.max(0, origExp - redExp);

    series.push({
      day: `Day ${d}`,
      delayNumber: d,
      originalExposure: origExp,
      redlinedExposure: redExp,
      savingsDelta: savings,
      isCurrentSelection: d === inputs.delayDays,
      // Backward compatibility aliases
      original: origExp,
      redlined: redExp,
    });
  }

  return series;
}

/**
 * Backward compatibility alias for existing components
 */
export function generateExposureCurve(
  params: ContractParams,
  inputs: SimulationInputs
) {
  return generateDualExposureSeries(params, inputs);
}
