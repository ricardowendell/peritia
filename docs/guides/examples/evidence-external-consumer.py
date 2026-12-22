#!/usr/bin/env python3
"""External-side read-only consumer template for a compliance evidence bundle.

This is a reproducible example, not a committed external-repository change and
not a live host/native integration. It invokes only the public Peritia
command-line/JSON contracts over an explicitly supplied existing bundle
directory and explicit current-facts JSON file:

  node <peritia-repo>/bin/peritia.mjs evidence inspect-bundle <bundle> \\
    --current <current> --json
  node <peritia-repo>/scripts/evidence-review-ready.mjs \\
    --bundle <bundle> --current <current> --json

It additionally reads only the published bundle-manifest.json contract file
in the supplied bundle directory. It is strictly read-only, deterministic,
model/network-free and caller-owned. It emits only deny, incomplete or
not-approved outcomes; a clean recorded-pass projection is still not-approved.
It never grants approval, transition, eligibility or merge authority and never
reads project-local operational state or private evidence stores.

Usage: python3 peritia_evidence_review.py <bundle-dir> <current-json> <peritia-repo>
Exit: 0 when a deterministic assessment outcome is emitted; 2 usage error.
"""

import json
import os
import stat
import subprocess
import sys

USAGE = (
    "Usage: python3 peritia_evidence_review.py "
    "<bundle-dir> <current-json> <peritia-repo>\n"
)

DENY = "deny"
INCOMPLETE = "incomplete"
NOT_APPROVED = "not-approved"
ALLOWED_OUTCOMES = (DENY, INCOMPLETE, NOT_APPROVED)


def read_published_manifest(bundle_dir):
    """Read only the published bundle-manifest.json contract file, safely."""
    path = os.path.join(bundle_dir, "bundle-manifest.json")
    try:
        info = os.lstat(path)
    except OSError:
        return None
    if stat.S_ISLNK(info.st_mode) or not stat.S_ISREG(info.st_mode):
        return None
    if info.st_size > 1024 * 1024:
        return None
    try:
        with open(path, "r", encoding="utf-8") as handle:
            value = json.load(handle)
    except (OSError, ValueError):
        return None
    if not isinstance(value, dict):
        return None
    return value


def run_contract(argv, cwd):
    """Run one public node contract without a shell; never write anything."""
    env = dict(os.environ)
    env["LC_ALL"] = "C"
    env["LANG"] = "C"
    env["TZ"] = "UTC"
    try:
        completed = subprocess.run(
            argv,
            cwd=cwd,
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            shell=False,
            timeout=60,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return {"exit_code": None, "json": None}
    try:
        parsed = json.loads(completed.stdout)
    except (TypeError, ValueError):
        parsed = None
    return {"exit_code": completed.returncode, "json": parsed}


def summarize_manifest(manifest):
    if not isinstance(manifest, dict):
        return {
            "present": False,
            "schema_version": None,
            "bundle_id": None,
            "producer": None,
        }
    producer = manifest.get("producer")
    if not isinstance(producer, dict):
        producer = None
    return {
        "present": True,
        "schema_version": manifest.get("schema_version"),
        "bundle_id": manifest.get("bundle_id"),
        "producer": producer,
    }


def classify(review_result, inspect_result):
    """Map public contract results to deny/incomplete/not-approved only."""
    review = review_result.get("json") if isinstance(review_result, dict) else None
    inspect = inspect_result.get("json") if isinstance(inspect_result, dict) else None
    if not isinstance(review, dict) or not isinstance(inspect, dict):
        return DENY, ["public_contract_unavailable"]
    reasons = []
    integrity = review.get("integrity")
    integrity_state = integrity.get("state") if isinstance(integrity, dict) else None
    invalidation = review.get("invalidation_reasons")
    if not isinstance(invalidation, list):
        invalidation = []
    obligations = review.get("obligations")
    if not isinstance(obligations, list):
        obligations = []
    dispositions = []
    for obligation in obligations:
        if isinstance(obligation, dict) and isinstance(
            obligation.get("disposition"), str
        ):
            dispositions.append(obligation["disposition"])
    if integrity_state == "findings":
        reasons.append("integrity_findings")
    for token in invalidation:
        if not isinstance(token, str):
            continue
        if token in (
            "bundle_findings",
            "embedded_receipt_claim_mismatch",
            "producer_not_trusted",
        ):
            reasons.append(token)
    for disposition in dispositions:
        if disposition in ("ineligible", "failed", "error", "conflict"):
            reasons.append("disposition_" + disposition)
    if reasons:
        return DENY, sorted(set(reasons))
    if review.get("exit_code") != 0:
        reasons.append("projection_nonzero")
    if inspect_result.get("exit_code") not in (0, 1):
        reasons.append("inspect_contract_error")
    for token in invalidation:
        if isinstance(token, str):
            reasons.append("invalidation_" + token)
    if review.get("conservative_rerun_required") is True:
        reasons.append("conservative_rerun_required")
    for disposition in dispositions:
        if disposition != "recorded-pass":
            reasons.append("disposition_" + disposition)
    if reasons:
        return INCOMPLETE, sorted(set(reasons))
    return NOT_APPROVED, []


def main(argv):
    if len(argv) == 1 and argv[0] in ("--help", "-h"):
        sys.stdout.write(USAGE)
        return 0
    if len(argv) != 3:
        sys.stderr.write(USAGE)
        return 2
    bundle_dir, current_file, peritia_repo = argv
    if not os.path.isdir(bundle_dir) or not os.path.isfile(current_file):
        sys.stderr.write(
            "evidence consumer: unreadable bundle directory or current facts file\n"
        )
        return 2
    if not os.path.isdir(peritia_repo):
        sys.stderr.write("evidence consumer: peritia repository path is not readable\n")
        return 2

    manifest = read_published_manifest(bundle_dir)
    node_bin = os.environ.get("NODE_BIN") or "node"
    inspect_script = os.path.join(peritia_repo, "bin", "peritia.mjs")
    review_script = os.path.join(peritia_repo, "scripts", "evidence-review-ready.mjs")
    cwd = os.getcwd()

    inspect_result = run_contract(
        [
            node_bin,
            inspect_script,
            "evidence",
            "inspect-bundle",
            bundle_dir,
            "--current",
            current_file,
            "--json",
        ],
        cwd,
    )
    review_result = run_contract(
        [
            node_bin,
            review_script,
            "--bundle",
            bundle_dir,
            "--current",
            current_file,
            "--json",
        ],
        cwd,
    )
    outcome, reasons = classify(review_result, inspect_result)
    if outcome not in ALLOWED_OUTCOMES:
        outcome = DENY
        reasons = ["unexpected_outcome_guarded"]
    review_json = (
        review_result.get("json") if isinstance(review_result.get("json"), dict) else {}
    )
    obligations = review_json.get("obligations")
    if not isinstance(obligations, list):
        obligations = []
    projection_obligations = []
    for item in obligations:
        if not isinstance(item, dict):
            continue
        projection_obligations.append(
            {
                "id": item.get("id"),
                "result": item.get("result"),
                "disposition": item.get("disposition"),
                "reasons": item.get("reasons")
                if isinstance(item.get("reasons"), list)
                else [],
            }
        )
    result = {
        "consumer": "peritia-evidence-external-consumer",
        "consumer_version": "1.0.0",
        "read_only": True,
        "deterministic": True,
        "model_free": True,
        "authority": "caller-owned assessment data only; never approval, transition or merge authority",
        "outcome": outcome,
        "reasons": reasons,
        "bundle": summarize_manifest(manifest),
        "called_contracts": [
            {
                "contract": "public evidence inspect-bundle JSON",
                "invocation": "bin/peritia.mjs evidence inspect-bundle <bundle> --current <file> --json",
                "exit_code": inspect_result.get("exit_code"),
                "schema": (inspect_result.get("json") or {}).get("schema")
                if isinstance(inspect_result.get("json"), dict)
                else None,
            },
            {
                "contract": "public review-ready projection JSON",
                "invocation": "scripts/evidence-review-ready.mjs --bundle <bundle> --current <file> --json",
                "exit_code": review_result.get("exit_code"),
                "schema": review_json.get("schema"),
            },
        ],
        "projection_exit_code": review_json.get("exit_code"),
        "invalidation_reasons": review_json.get("invalidation_reasons")
        if isinstance(review_json.get("invalidation_reasons"), list)
        else [],
        "dependency_coverage": review_json.get("dependency_coverage"),
        "conservative_rerun_required": review_json.get("conservative_rerun_required"),
        "obligations": projection_obligations,
    }
    sys.stdout.write(json.dumps(result, indent=2, sort_keys=True) + "\n")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception:
        sys.stderr.write("evidence consumer: unexpected error\n")
        sys.exit(2)
