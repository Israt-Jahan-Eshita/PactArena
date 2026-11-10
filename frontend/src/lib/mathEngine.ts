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

export function generateExposureCurve(
  params: ContractParams,
  inputs: SimulationInputs
) {
  const points = [];
  const maxDays = Math.max(45, inputs.delayDays + 15);

  for (let d = 0; d <= maxDays; d += 3) {
    // 1. Original Contract (0 grace period, uncapped)
    const origEffectiveDelay = d;
    const origDelayPenalties = params.V * params.r * origEffectiveDelay;
    const origScopeLoss = params.W_unpaid * (1.0 + inputs.scopeCreepPct);
    const origSla = inputs.slaBreach ? params.P_sla : 0;
    const origGross = origScopeLoss + origDelayPenalties + origSla;
    const origVal = params.L_cap > 0 ? Math.min(params.L_cap, origGross) : origGross;

    // 2. PactArena Redlined Contract (10d grace period, 1.0x cap, 0.5% weekly capped)
    const redlineGrace = Math.max(10, params.t_grace);
    const redlineRate = Math.min(0.005 / 7.0, params.r);
    const redlineCap = params.V * 1.0;
    const redlineEffectiveDelay = Math.max(0, d - redlineGrace);
    const redlinePenalty = Math.min(params.V * 0.05, params.V * redlineRate * redlineEffectiveDelay);
    const redlineScopeLoss = params.W_unpaid * (1.0 + inputs.scopeCreepPct * 0.3);
    const redlineSla = inputs.slaBreach ? params.P_sla * 0.3 : 0;
    const redlineGross = redlineScopeLoss + redlinePenalty + redlineSla;
    const redlineVal = Math.min(redlineCap, redlineGross);

    points.push({
      day: `Day ${d}`,
      original: Math.round(origVal),
      redlined: Math.round(redlineVal),
      isCurrentSelection: d === inputs.delayDays
    });
  }

  return points;
}

