import logging
from typing import List, Dict, Any, Tuple
import networkx as nx

logger = logging.getLogger(__name__)

class ContractGraphEngine:
    """
    Symbolic Neuro-Symbolic Graph Engine using NetworkX.
    Detects circular deadlock traps (Tarjan SCC / simple cycles)
    and computes domino risk cascades via safe DAG condensation.
    """

    def __init__(self):
        self.graph = nx.DiGraph()

    def build_graph(self, clauses: List[Dict[str, Any]], explicit_edges: List[Dict[str, Any]] = None) -> nx.DiGraph:
        self.graph.clear()
        
        # 1. Add Clause Nodes (accounting for selected_redline risk mitigation)
        for c in clauses:
            c_id = str(c.get("id") or c.get("clause_number"))
            base_score = float(c.get("risk_score", 0.0))
            sel_redline = str(c.get("selected_redline") or "ORIGINAL").upper()
            if sel_redline == "BALANCED":
                eff_score = round(base_score * 0.35, 1)
                eff_level = "SAFE"
            elif sel_redline == "AGGRESSIVE":
                eff_score = round(base_score * 0.20, 1)
                eff_level = "SAFE"
            elif sel_redline == "FALLBACK":
                eff_score = round(base_score * 0.50, 1)
                eff_level = "SAFE" if eff_score < 50 else "HIGH"
            else:
                eff_score = base_score
                eff_level = c.get("risk_level", "SAFE")

            self.graph.add_node(
                c_id,
                clause_id=c_id,
                clause_number=c.get("clause_number", ""),
                title=c.get("title", f"Clause {c.get('clause_number', '')}"),
                category=c.get("cuad_category", "General"),
                risk_level=eff_level,
                original_risk_level=c.get("risk_level", "SAFE"),
                risk_score=eff_score,
                original_risk_score=base_score,
                selected_redline=sel_redline,
                source_doc=c.get("source_doc", ""),
                page=c.get("page_number", 1)
            )

        # 2. Add Explicit Edges if provided
        if explicit_edges:
            for e in explicit_edges:
                src = str(e.get("source") or e.get("source_clause_id"))
                tgt = str(e.get("target") or e.get("target_clause_id"))
                rel = e.get("relationship_type", "DEPENDS_ON")
                expl = e.get("trap_explanation", "")
                if self.graph.has_node(src) and self.graph.has_node(tgt):
                    self.graph.add_edge(src, tgt, relationship=rel, explanation=expl)

        # 3. Heuristic / Semantic Cross-Clause Linker
        # If no explicit edges exist, infer relationships from text references (e.g. "subject to Section 3.1", "pursuant to Clause 14.2")
        if not explicit_edges:
            import re
            for c in clauses:
                src_id = str(c.get("id") or c.get("clause_number"))
                src_num = str(c.get("clause_number", "")).strip().lower()
                text = (c.get("original_text") or c.get("text", "")).lower()
                for target_c in clauses:
                    tgt_id = str(target_c.get("id") or target_c.get("clause_number"))
                    tgt_num = str(target_c.get("clause_number", "")).strip().lower()
                    if tgt_num and tgt_num != src_num and tgt_id != src_id:
                        # Match explicit "Clause X.Y" or "Section X.Y" or exact decimal boundary
                        ref_pattern = r'\b(?:clause|section|article)\s+' + re.escape(tgt_num) + r'(?!\.\d)\b'
                        if re.search(ref_pattern, text):
                            self.graph.add_edge(
                                src_id, tgt_id,
                                relationship="CROSS_REFERENCE",
                                explanation=f"Clause {c.get('clause_number')} directly cross-references Clause {target_c.get('clause_number')}"
                            )

        return self.graph

    def detect_cycles(self) -> List[List[str]]:
        """Detects circular deadlock traps deterministically."""
        try:
            cycles = list(nx.simple_cycles(self.graph))
            return cycles
        except Exception as e:
            logger.warning(f"Cycle detection error: {e}")
            return []

    def get_longest_domino_chain(self) -> List[str]:
        """
        Gotcha #1 Fix: Computes longest risk domino chain.
        Safely condenses cycles using nx.condensation(G) to guarantee a DAG,
        weights super-nodes by member count and cumulative risk score,
        and deterministically orders member clauses.
        """
        if len(self.graph.nodes) == 0:
            return []

        try:
            # If graph is already a DAG
            if nx.is_directed_acyclic_graph(self.graph):
                return nx.dag_longest_path(self.graph)
            
            # If graph has cycles, condense SCCs into single super-nodes
            condensed = nx.condensation(self.graph)
            
            # Weight nodes in condensed graph by total risk score & member count
            for u in condensed.nodes:
                members = condensed.nodes[u]["members"]
                risk_sum = sum(float(self.graph.nodes[m].get("risk_score", 10.0)) for m in members if m in self.graph.nodes)
                # Higher weight for multi-node cycle clusters (SCCs)
                condensed.nodes[u]["weight"] = risk_sum + (len(members) * 50.0)

            # Find the path in condensed DAG that maximizes cumulative weight
            topo_order = list(nx.topological_sort(condensed))
            dist = {node: condensed.nodes[node]["weight"] for node in topo_order}
            prev = {node: None for node in topo_order}

            for u in topo_order:
                for v in condensed.successors(u):
                    cand = dist[u] + condensed.nodes[v]["weight"]
                    if cand > dist[v]:
                        dist[v] = cand
                        prev[v] = u

            best_sink = max(dist, key=dist.get) if dist else topo_order[0]
            
            curr = best_sink
            best_condensed_path = []
            while curr is not None:
                best_condensed_path.append(curr)
                curr = prev[curr]
            best_condensed_path.reverse()

            # Expand super-nodes back to original clause nodes with deterministic ordering
            expanded_path = []
            for super_node in best_condensed_path:
                members = list(condensed.nodes[super_node]["members"])
                sorted_members = sorted(
                    members,
                    key=lambda m: (
                        float(self.graph.nodes[m].get("risk_score", 0.0)) if m in self.graph.nodes else 0.0,
                        str(self.graph.nodes[m].get("clause_number", m)) if m in self.graph.nodes else str(m)
                    ),
                    reverse=True
                )
                expanded_path.extend(sorted_members)
            return expanded_path
        except Exception as e:
            logger.warning(f"Longest path error: {e}")
            return list(self.graph.nodes)[:3]

    def export_react_flow_topology(self) -> Dict[str, Any]:
        """Converts graph to React Flow compatible format for frontend rendering."""
        detected_cycles = self.detect_cycles()
        cycle_node_set = set()
        for cyc in detected_cycles:
            cycle_node_set.update(cyc)

        domino_chain = self.get_longest_domino_chain()

        rf_nodes = []
        for idx, (node_id, data) in enumerate(self.graph.nodes(data=True)):
            sel_redline = str(data.get("selected_redline") or "ORIGINAL").upper()
            is_mitigated = sel_redline != "ORIGINAL"
            in_cycle = (node_id in cycle_node_set) and not is_mitigated
            rf_nodes.append({
                "id": str(node_id),
                "type": "clauseNode",
                "position": {"x": 120 + (idx % 3) * 260, "y": 80 + (idx // 3) * 160},
                "data": {
                    "clause_number": data.get("clause_number", node_id),
                    "title": data.get("title", ""),
                    "category": data.get("category", "General"),
                    "risk_level": data.get("risk_level", "SAFE"),
                    "original_risk_level": data.get("original_risk_level", data.get("risk_level", "SAFE")),
                    "risk_score": data.get("risk_score", 0.0),
                    "original_risk_score": data.get("original_risk_score", data.get("risk_score", 0.0)),
                    "selected_redline": sel_redline,
                    "source_doc": data.get("source_doc", ""),
                    "page": data.get("page", 1),
                    "is_in_cycle": in_cycle
                }
            })

        rf_edges = []
        for edge_idx, (u, v, data) in enumerate(self.graph.edges(data=True)):
            u_mitigated = str(self.graph.nodes[u].get("selected_redline", "ORIGINAL")).upper() != "ORIGINAL" if u in self.graph.nodes else False
            v_mitigated = str(self.graph.nodes[v].get("selected_redline", "ORIGINAL")).upper() != "ORIGINAL" if v in self.graph.nodes else False
            is_cycle_edge = (u in cycle_node_set) and (v in cycle_node_set) and not (u_mitigated or v_mitigated)
            rf_edges.append({
                "id": f"e-{u}-{v}-{edge_idx}",
                "source": str(u),
                "target": str(v),
                "type": "smoothstep",
                "animated": is_cycle_edge,
                "label": "MITIGATED_LINK" if ((u in cycle_node_set and v in cycle_node_set) and (u_mitigated or v_mitigated)) else data.get("relationship", "DEPENDS_ON"),
                "data": {
                    "relationship": data.get("relationship", "DEPENDS_ON"),
                    "explanation": data.get("explanation", ""),
                    "is_cycle": is_cycle_edge
                },
                "style": {
                    "stroke": "#ef4444" if is_cycle_edge else ("#10b981" if (u_mitigated or v_mitigated) else "#6366f1"),
                    "strokeWidth": 3 if is_cycle_edge else 1.5
                }
            })

        return {
            "nodes": rf_nodes,
            "edges": rf_edges,
            "detected_cycles": detected_cycles,
            "has_circular_deadlock": len(detected_cycles) > 0,
            "domino_chain": domino_chain
        }

