import time
import math
from typing import Dict, Any, List
import numpy as np

def calculate_worst_case_exposure(
    contract_value: float,
    unpaid_wip: float,
    scope_creep_pct: float,
    penalty_rate_daily: float,
    delay_days: int,
    grace_period_days: int,
    liability_cap: float,
    sla_penalty: float = 0.0
) -> float:
    """
    Deterministic Worst-Case Exposure formula (<1ms execution):
    E_worst(Δt, s) = min(L_cap, W_unpaid * (1 + s) + V * r * max(0, Δt - t_grace) + P_sla)
    """
    effective_delay = max(0, delay_days - grace_period_days)
    delay_penalties = contract_value * penalty_rate_daily * effective_delay
    creep_loss = unpaid_wip * (1.0 + scope_creep_pct)
    gross_exposure = creep_loss + delay_penalties + sla_penalty

    # If liability cap <= 0, contract is uncapped (infinite risk)
    if liability_cap <= 0:
        return round(gross_exposure, 2)
    return round(min(liability_cap, gross_exposure), 2)

def calculate_redlined_exposure(
    contract_value: float,
    unpaid_wip: float,
    scope_creep_pct: float,
    penalty_rate_daily: float,
    delay_days: int,
    grace_period_days: int,
    liability_cap: float,
    sla_penalty: float = 0.0
) -> float:
    """
    PactArena Redlined Capped Exposure (Green Curve):
    Applies standard Arbiter compromise terms:
    - 10-day cure window
    - 0.5% weekly capped delay penalty
    - 1.0x contract value aggregate liability cap
    - 70% scope creep mitigation via formal change order procedure
    """
    redline_grace = max(10, grace_period_days)
    redline_rate = min(0.005 / 7.0, penalty_rate_daily)
    effective_delay = max(0, delay_days - redline_grace)
    redline_penalty = min(contract_value * 0.05, contract_value * redline_rate * effective_delay)
    redline_scope_loss = unpaid_wip * (1.0 + (scope_creep_pct * 0.3))
    redline_sla_penalty = sla_penalty * 0.3
    redline_gross = redline_scope_loss + redline_penalty + redline_sla_penalty
    
    redline_cap = min(liability_cap, contract_value * 1.0) if liability_cap > 0 else (contract_value * 1.0)
    return round(min(redline_cap, redline_gross), 2)

def run_monte_carlo_simulation(
    contract_value: float,
    unpaid_wip: float,
    penalty_rate_daily: float,
    delay_days_input: int,
    scope_creep_pct_input: float,
    original_liability_cap: float = 0.0,
    grace_period_days: int = 0,
    sla_penalty: float = 0.0,
    num_runs: int = 500
) -> Dict[str, Any]:
    """
    500-Run Vectorized Monte Carlo cash-flow simulation comparing
    Original Contract vs. PactArena Balanced Redlined Contract.
    """
    start_time = time.perf_counter()

    np.random.seed(42)  # Deterministic seed for reproducible testing

    # Simulate random client delay shock: LogNormal(mu, sigma)
    mu = np.log(max(1.0, float(delay_days_input)))
    sigma = 0.45
    simulated_delays = np.random.lognormal(mean=mu, sigma=sigma, size=num_runs)

    # Simulate random scope creep shock: Beta distribution scaled to 0-50%
    simulated_scope = np.clip(np.random.beta(a=2.0, b=5.0, size=num_runs) * 0.5 + (scope_creep_pct_input * 0.5), 0.0, 0.6)

    # 1. Original Contract Trajectories (Grace period subtracted, liability cap applied if set)
    orig_delays = np.maximum(0.0, simulated_delays - float(grace_period_days))
    orig_penalty = contract_value * penalty_rate_daily * orig_delays
    orig_wip_loss = unpaid_wip * (1.0 + simulated_scope)
    orig_gross = orig_wip_loss + orig_penalty + sla_penalty
    if original_liability_cap > 0:
        orig_trajectories = np.minimum(original_liability_cap, orig_gross)
    else:
        orig_trajectories = orig_gross

    # 2. PactArena Redlined Contract Trajectories (10-day grace period, 1.0x liability cap, 0.5% capped penalty)
    redline_grace = max(10, grace_period_days)
    redline_rate = min(0.005 / 7.0, penalty_rate_daily)  # 0.5% weekly capped
    redline_cap = min(original_liability_cap, contract_value * 1.0) if original_liability_cap > 0 else (contract_value * 1.0)
    redline_delays = np.maximum(0.0, simulated_delays - redline_grace)
    redline_penalty = np.minimum(contract_value * 0.05, contract_value * redline_rate * redline_delays)
    redline_wip_loss = unpaid_wip * (1.0 + (simulated_scope * 0.3))  # Scope creep limited by change order clause
    redline_gross = redline_wip_loss + redline_penalty + (sla_penalty * 0.3)
    redline_trajectories = np.minimum(redline_cap, redline_gross)

    # Compute Percentiles (Value-at-Risk)
    p10_orig, p50_orig, p95_orig = np.percentile(orig_trajectories, [10, 50, 95])
    p10_red, p50_red, p95_red = np.percentile(redline_trajectories, [10, 50, 95])

    exec_time_ms = round((time.perf_counter() - start_time) * 1000, 2)

    # Generate distribution curves for Recharts
    bins = 15
    counts_orig, bin_edges_orig = np.histogram(orig_trajectories, bins=bins)
    counts_red, bin_edges_red = np.histogram(redline_trajectories, bins=bins)

    histogram_data = []
    for i in range(bins):
        histogram_data.append({
            "bin": f"${int(bin_edges_orig[i]):,} - ${int(bin_edges_orig[i+1]):,}",
            "original_runs": int(counts_orig[i]),
            "redlined_runs": int(counts_red[i]) if i < len(counts_red) else 0
        })

    # Synchronized Dual-Curve Series (0 to 60 days, step 5)
    curve_series = []
    for d in range(0, 65, 5):
        orig_val = calculate_worst_case_exposure(
            contract_value=contract_value,
            unpaid_wip=unpaid_wip,
            scope_creep_pct=scope_creep_pct_input,
            penalty_rate_daily=penalty_rate_daily,
            delay_days=d,
            grace_period_days=grace_period_days,
            liability_cap=original_liability_cap,
            sla_penalty=sla_penalty
        )
        red_val = calculate_redlined_exposure(
            contract_value=contract_value,
            unpaid_wip=unpaid_wip,
            scope_creep_pct=scope_creep_pct_input,
            penalty_rate_daily=penalty_rate_daily,
            delay_days=d,
            grace_period_days=grace_period_days,
            liability_cap=original_liability_cap,
            sla_penalty=sla_penalty
        )
        curve_series.append({
            "day": f"Day {d}",
            "delay_days": d,
            "original_exposure": orig_val,
            "redlined_exposure": red_val,
            "savings_delta": max(0.0, round(orig_val - red_val, 2))
        })

    return {
        "execution_time_ms": exec_time_ms,
        "num_runs": num_runs,
        "original_contract": {
            "p10_var": round(float(p10_orig), 2),
            "p50_median_var": round(float(p50_orig), 2),
            "p95_worst_var": round(float(p95_orig), 2)
        },
        "pactarena_redline": {
            "p10_var": round(float(p10_red), 2),
            "p50_median_var": round(float(p50_red), 2),
            "p95_worst_var": round(float(p95_red), 2)
        },
        "risk_reduction_pct": round(float(((p95_orig - p95_red) / max(1.0, p95_orig)) * 100.0), 1),
        "histogram": histogram_data,
        "curve_series": curve_series
    }
