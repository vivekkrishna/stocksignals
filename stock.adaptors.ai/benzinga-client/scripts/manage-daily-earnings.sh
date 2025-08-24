#!/bin/bash

# Daily Earnings Management Script
# Simplified interface for managing the daily earnings system

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LAUNCHER_SCRIPT="$SCRIPT_DIR/start-daily-earnings.sh"

show_menu() {
    echo "📊 Daily Earnings Management"
    echo "=========================="
    echo ""
    echo "1. 🚀 Start daemon (auto start/stop during market hours)"
    echo "2. 🛑 Stop daemon"
    echo "3. 📊 Check status"
    echo "4. 📅 Setup automatic scheduling (cron)"
    echo "5. 🔧 Run once (manual mode)"
    echo "6. 📝 View logs"
    echo "7. ❌ Exit"
    echo ""
}

view_logs() {
    local log_file="$(dirname "$SCRIPT_DIR")/daily-earnings-data/daemon.log"
    if [ -f "$log_file" ]; then
        echo "📝 Viewing last 50 lines of daemon log:"
        echo "======================================="
        tail -50 "$log_file"
    else
        echo "⚠️  No log file found at: $log_file"
    fi
}

while true; do
    show_menu
    read -p "Choose an option (1-7): " choice
    echo ""
    
    case $choice in
        1)
            "$LAUNCHER_SCRIPT" --daemon
            ;;
        2)
            "$LAUNCHER_SCRIPT" --stop
            ;;
        3)
            "$LAUNCHER_SCRIPT" --status
            ;;
        4)
            "$LAUNCHER_SCRIPT" --schedule
            ;;
        5)
            "$LAUNCHER_SCRIPT"
            ;;
        6)
            view_logs
            ;;
        7)
            echo "👋 Goodbye!"
            exit 0
            ;;
        *)
            echo "❌ Invalid option. Please choose 1-7."
            ;;
    esac
    
    echo ""
    read -p "Press Enter to continue..."
    echo ""
done