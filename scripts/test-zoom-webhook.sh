#!/usr/bin/env bash
# Test payload for Zapier Catch Hook (Zoom-style).
#
# Who-picked-up-the-call is payload.object.accepted_by.name (NOT callee_name —
# callee is often the queue/line name). Override for your LO:
#   ACCEPTED_BY_NAME='Jessica Sherard' ACCEPTED_BY_EXT='11801' ./scripts/test-zoom-webhook.sh
set -euo pipefail

WEBHOOK_URL="${WEBHOOK_URL:-https://hooks.zapier.com/hooks/catch/12042550/ujttkak/}"
CALLER_NUMBER="${CALLER_NUMBER:-+17735559876}"
ACCEPTED_BY_NAME="${ACCEPTED_BY_NAME:-Nikk Smith}"
ACCEPTED_BY_EXT="${ACCEPTED_BY_EXT:-11814}"

curl -sS -X POST "$WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -d @- <<EOF
{
  "event": "phone.callee_answered",
  "event_ts": 1776362884100,
  "payload": {
    "account_id": "QBkZ-GJlTp-4d1KU4GxXZg",
    "object": {
      "call_id": "7571128801383041919",
      "call_log_id": "3563b6cd-09ab-456a-ab96-7840a7d32ac4",
      "call_history_id": "20251110-b7ad55ca-03e1-4268-bc84-678c695b6d50",
      "call_element_id": "20251110-b7ad55ca-03e1-4268-bc84-678c695b6d50",
      "direction": "inbound",
      "date_time": "2025-11-10T16:06:44Z",
      "caller_number": "${CALLER_NUMBER}",
      "caller_number_type": 2,
      "caller_name": "Nikkolas Smith",
      "callee_number": "11802",
      "callee_number_type": 1,
      "callee_name": "Arsalan Rashid",
      "owner": {
        "type": "callQueue",
        "id": "F_xnzRauThG9Lt3sZmhA4g",
        "name": "Georgia Landing Page",
        "extension_number": "11802"
      },
      "accepted_by": {
        "name": "${ACCEPTED_BY_NAME}",
        "extension_number": "${ACCEPTED_BY_EXT}"
      }
    }
  }
}
EOF

echo
