// Excerpts from commit a13b5a6, (c) 2026 eunomia-bpf org. MIT. See LICENSE-AGENTSIGHT.txt.
const source = [
  {
    "module": "agent-session/src/parser.rs",
    "link": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agent-session/src/parser.rs#L266-L273",
    "code": "fn is_cursor_parent_transcript(path: &Path) -> bool {\n    is_cursor_transcript(path)\n        && path.file_stem().is_some_and(|stem| {\n            path.parent()\n                .and_then(|dir| dir.file_name())\n                .is_some_and(|dir| dir == stem)\n        })\n}",
    "line": 266,
    "test": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agentsight-capture/src/sources/agent_native.rs#L1390-L1407"
  },
  {
    "module": "agent-session/src/parser.rs",
    "link": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agent-session/src/parser.rs#L71-L87",
    "code": "fn cursor_candidate_updated(path: &Path, parent_updated: SystemTime) -> SystemTime {\n    let mut updated = parent_updated;\n    let Some(subagents) = path.parent().map(|dir| dir.join(\"subagents\")) else {\n        return updated;\n    };\n    let Ok(entries) = fs::read_dir(subagents) else {\n        return updated;\n    };\n    for entry in entries.flatten() {\n        if entry.path().extension().and_then(|ext| ext.to_str()) == Some(\"jsonl\")\n            && let Ok(meta) = entry.metadata()\n        {\n            updated = updated.max(meta.modified().unwrap_or(UNIX_EPOCH));\n        }\n    }\n    updated\n}",
    "line": 71,
    "test": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agentsight-capture/src/sources/agent_native.rs#L1410-L1436"
  },
  {
    "module": "agent-session/src/parser.rs",
    "link": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agent-session/src/parser.rs#L89-L120",
    "code": "fn dedupe_cursor_candidates(out: &mut Vec<SessionCandidate>) {\n    let mut best: BTreeMap<String, (bool, SystemTime, usize)> = BTreeMap::new();\n    let mut drop = vec![false; out.len()];\n    for (idx, candidate) in out.iter().enumerate() {\n        if candidate.agent != AGENT_CURSOR {\n            continue;\n        }\n        let Some(stem) = candidate.path.file_stem().and_then(|stem| stem.to_str()) else {\n            continue;\n        };\n        let rank = (\n            !cursor_is_empty_window(&candidate.path),\n            candidate.updated,\n            idx,\n        );\n        match best.get_mut(stem) {\n            None => {\n                best.insert(stem.to_string(), rank);\n            }\n            Some(entry) => {\n                if (rank.0, rank.1) > (entry.0, entry.1) {\n                    drop[entry.2] = true;\n                    *entry = rank;\n                } else {\n                    drop[idx] = true;\n                }\n            }\n        }\n    }\n    let mut drop = drop.into_iter();\n    out.retain(|_| !drop.next().unwrap_or_default());\n}",
    "line": 89,
    "test": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agentsight-capture/src/sources/agent_native.rs#L1439-L1459"
  },
  {
    "module": "agentsight-capture/src/sources/agent_native.rs",
    "link": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agentsight-capture/src/sources/agent_native.rs#L363-L399",
    "code": "fn enrich_cursor_session(conn: &rusqlite::Connection, session: &mut LocalSession) {\n    let composer_id = session.session_id.clone();\n    if let Some(header) = cursor_composer_header(conn, &composer_id) {\n        if header.created_at_ms.is_some() {\n            session.start_timestamp_ms = header.created_at_ms;\n        }\n        if let Some(updated_ms) = header.updated_at_ms {\n            session.end_timestamp_ms = Some(updated_ms);\n            session.last_message_at = Some(iso_utc_from_ms(updated_ms));\n        }\n        if let (Some(start), Some(end)) = (session.start_timestamp_ms, session.end_timestamp_ms) {\n            session.duration_ms = end.saturating_sub(start);\n        }\n    }\n    if let Some(data) = cursor_composer_data(conn, &composer_id) {\n        if data.model.is_some() {\n            session.model = data.model;\n        }\n        if data.workspace_path.is_some() {\n            session.cwd = data.workspace_path;\n        }\n    }\n    // Roll up across delegated runs, or the sessions that delegated most under-report.\n    let mut usage = cursor_bubble_tokens(conn, &composer_id);\n    for child_id in cursor_subagent_ids(&session.path) {\n        let child = cursor_bubble_tokens(conn, &child_id);\n        usage.input_tokens += child.input_tokens;\n        usage.output_tokens += child.output_tokens;\n        usage.total_tokens += child.total_tokens;\n    }\n    if usage.total_tokens > 0 {\n        if let Some(model) = session.model.as_deref() {\n            session.model_usage.insert(model.to_string(), usage.clone());\n        }\n        session.usage = usage;\n    }\n}",
    "line": 363,
    "test": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agentsight-capture/src/sources/agent_native.rs#L1195-L1222"
  },
  {
    "module": "agentsight-capture/src/sources/agent_native.rs",
    "link": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agentsight-capture/src/sources/agent_native.rs#L348-L361",
    "code": "fn enrich_cursor_sessions_in_home(home: &Path, sessions: &mut [LocalSession]) {\n    let Some(db_path) = cursor_state_db_path(home) else {\n        return;\n    };\n    let Some(conn) = open_cursor_state_db(&db_path) else {\n        return;\n    };\n    for session in sessions\n        .iter_mut()\n        .filter(|session| session.agent_type == CURSOR_AGENT_TYPE)\n    {\n        enrich_cursor_session(&conn, session);\n    }\n}",
    "line": 348,
    "test": "https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/agentsight-capture/src/sources/agent_native.rs#L1255-L1267"
  }
];
