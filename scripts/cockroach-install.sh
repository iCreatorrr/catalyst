#!/usr/bin/env bash
#
# cockroach-install.sh — Install the Catalyst cockroach as a systemd user service.
#
# Usage: cockroach-install.sh [--uninstall]
#
# Requires: node, systemctl --user

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CATALYST_DIR="$(dirname "$SCRIPT_DIR")"
COCKROACH_JS="$CATALYST_DIR/src/cockroach.js"
SERVICE_NAME="catalyst-cockroach"
SERVICE_DIR="$HOME/.config/systemd/user"
SERVICE_FILE="$SERVICE_DIR/$SERVICE_NAME.service"
NODE_BIN=$(which node)

if [[ "${1:-}" == "--uninstall" ]]; then
  echo "[catalyst] Uninstalling cockroach service..."
  systemctl --user stop "$SERVICE_NAME" 2>/dev/null || true
  systemctl --user disable "$SERVICE_NAME" 2>/dev/null || true
  rm -f "$SERVICE_FILE"
  systemctl --user daemon-reload
  echo "[catalyst] Cockroach service removed."
  exit 0
fi

# Verify cockroach.js exists
if [[ ! -f "$COCKROACH_JS" ]]; then
  echo "ERROR: cockroach.js not found at $COCKROACH_JS" >&2
  exit 1
fi

# Verify node exists
if [[ -z "$NODE_BIN" ]]; then
  echo "ERROR: node not found in PATH" >&2
  exit 1
fi

# Create systemd user directory
mkdir -p "$SERVICE_DIR"

# Write service file
cat > "$SERVICE_FILE" << SERVICEEOF
[Unit]
Description=Catalyst Cockroach — OpenClaw monitoring and observation
After=network.target

[Service]
Type=simple
ExecStart=$NODE_BIN $COCKROACH_JS
Restart=always
RestartSec=30
Environment=HOME=$HOME
Environment=PATH=$HOME/.npm-global/bin:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin
Environment=OPENCLAW_WORKSPACE=$HOME/.openclaw/workspace
WorkingDirectory=$CATALYST_DIR

# Logging
StandardOutput=append:$HOME/.openclaw/catalyst-backups/cockroach.log
StandardError=append:$HOME/.openclaw/catalyst-backups/cockroach-error.log

# Resource limits
MemoryMax=128M
CPUQuota=5%

[Install]
WantedBy=default.target
SERVICEEOF

echo "[catalyst] Service file written to $SERVICE_FILE"

# Ensure log directory exists
mkdir -p "$HOME/.openclaw/catalyst-backups"

# Reload systemd, enable, and start
systemctl --user daemon-reload
systemctl --user enable "$SERVICE_NAME"
systemctl --user start "$SERVICE_NAME"

# Verify it's running
sleep 2
if systemctl --user is-active --quiet "$SERVICE_NAME"; then
  echo "[catalyst] Cockroach service is running."
  echo ""
  echo "Commands:"
  echo "  systemctl --user status $SERVICE_NAME    # Check status"
  echo "  journalctl --user -u $SERVICE_NAME -f    # Follow logs"
  echo "  systemctl --user restart $SERVICE_NAME   # Restart"
  echo "  bash $SCRIPT_DIR/cockroach-status.sh     # Quick status"
  echo "  bash $SCRIPT_DIR/cockroach-install.sh --uninstall  # Remove"
else
  echo "[catalyst] WARNING: Service may not have started. Check:"
  echo "  systemctl --user status $SERVICE_NAME"
  echo "  journalctl --user -u $SERVICE_NAME --no-pager -n 20"
fi
