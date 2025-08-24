#!/bin/bash

# Daily Earnings Launcher Script
# This script starts the daily earnings monitoring system with automatic scheduling
#
# Usage:
#   ./start-daily-earnings.sh                    # Run once (manual mode)
#   ./start-daily-earnings.sh --daemon           # Run as daemon with auto start/stop
#   ./start-daily-earnings.sh --schedule         # Set up cron jobs for automatic scheduling
#   ./start-daily-earnings.sh --stop             # Stop running daemon
#   ./start-daily-earnings.sh --status           # Check daemon status

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
PID_FILE="$PROJECT_DIR/daily-earnings-data/daily-earnings.pid"
LOG_FILE="$PROJECT_DIR/daily-earnings-data/daemon.log"

# Market hours (Eastern Time)
MARKET_START_HOUR=9    # 9:00 AM ET
MARKET_END_HOUR=16     # 4:00 PM ET

show_usage() {
    echo "Daily Earnings Launcher"
    echo ""
    echo "Usage:"
    echo "  $0                    Run once (manual mode)"
    echo "  $0 --daemon           Run as daemon with auto start/stop"
    echo "  $0 --schedule         Set up cron jobs for automatic scheduling"
    echo "  $0 --stop             Stop running daemon"
    echo "  $0 --status           Check daemon status"
    echo "  $0 --help             Show this help"
}

check_market_hours() {
    local current_hour=$(date +%H)
    local current_hour_int=$((10#$current_hour))
    
    if [ $current_hour_int -ge $MARKET_START_HOUR ] && [ $current_hour_int -lt $MARKET_END_HOUR ]; then
        return 0  # Market is open
    else
        return 1  # Market is closed
    fi
}

is_weekday() {
    local day_of_week=$(date +%u)  # 1=Monday, 7=Sunday
    [ $day_of_week -le 5 ]  # Monday through Friday
}

start_daemon() {
    echo "🌅 Starting Daily Earnings Daemon..."
    echo "📅 Date: $(date '+%Y-%m-%d')"
    echo "⏰ Time: $(date '+%H:%M:%S')"
    
    # Check if already running
    if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
        echo "⚠️  Daemon is already running (PID: $(cat "$PID_FILE"))"
        return 1
    fi
    
    # Ensure directories exist
    mkdir -p "$(dirname "$PID_FILE")"
    mkdir -p "$(dirname "$LOG_FILE")"
    
    # Start daemon in background
    nohup bash -c "
        while true; do
            if is_weekday && check_market_hours; then
                echo \"[\$(date)] 🚀 Market hours - starting earnings monitoring...\" >> \"$LOG_FILE\"
                cd \"$PROJECT_DIR\" && ./gradlew dailyEarnings >> \"$LOG_FILE\" 2>&1
            else
                echo \"[\$(date)] 😴 Outside market hours - sleeping...\" >> \"$LOG_FILE\"
                sleep 300  # Check every 5 minutes
            fi
        done
    " > "$LOG_FILE" 2>&1 &
    
    echo $! > "$PID_FILE"
    echo "✅ Daemon started (PID: $!)"
    echo "📝 Logs: $LOG_FILE"
}

stop_daemon() {
    if [ -f "$PID_FILE" ]; then
        local pid=$(cat "$PID_FILE")
        if kill -0 "$pid" 2>/dev/null; then
            echo "🛑 Stopping daemon (PID: $pid)..."
            kill "$pid"
            rm -f "$PID_FILE"
            echo "✅ Daemon stopped"
        else
            echo "⚠️  Daemon not running (stale PID file)"
            rm -f "$PID_FILE"
        fi
    else
        echo "⚠️  Daemon not running (no PID file)"
    fi
}

check_status() {
    if [ -f "$PID_FILE" ]; then
        local pid=$(cat "$PID_FILE")
        if kill -0 "$pid" 2>/dev/null; then
            echo "✅ Daemon is running (PID: $pid)"
            echo "📝 Log file: $LOG_FILE"
            if check_market_hours && is_weekday; then
                echo "🟢 Market is currently OPEN"
            else
                echo "🔴 Market is currently CLOSED"
            fi
        else
            echo "❌ Daemon not running (stale PID file)"
            rm -f "$PID_FILE"
        fi
    else
        echo "❌ Daemon not running"
    fi
}

setup_cron() {
    echo "📅 Setting up cron jobs for automatic scheduling..."
    
    # Create cron entries
    local cron_start="0 $MARKET_START_HOUR * * 1-5 cd $SCRIPT_DIR && ./start-daily-earnings.sh --daemon"
    local cron_stop="0 $MARKET_END_HOUR * * 1-5 cd $SCRIPT_DIR && ./start-daily-earnings.sh --stop"
    
    # Add to crontab (avoiding duplicates)
    (crontab -l 2>/dev/null | grep -v "start-daily-earnings.sh"; echo "$cron_start"; echo "$cron_stop") | crontab -
    
    echo "✅ Cron jobs added:"
    echo "   Start: Daily at ${MARKET_START_HOUR}:00 AM (weekdays)"
    echo "   Stop:  Daily at ${MARKET_END_HOUR}:00 PM (weekdays)"
    echo ""
    echo "💡 To view cron jobs: crontab -l"
    echo "💡 To remove cron jobs: crontab -e"
}

run_once() {
    echo "🌅 Starting Daily Earnings Launcher (Manual Mode)..."
    echo "📅 Date: $(date '+%Y-%m-%d')"
    echo "⏰ Time: $(date '+%H:%M:%S')"
    echo ""

    # Check if BENZINGA_API_KEY is set
    if [ -z "$BENZINGA_API_KEY" ]; then
        echo "⚠️  Warning: BENZINGA_API_KEY environment variable is not set"
        echo "💡 Please set your API key: export BENZINGA_API_KEY='your-api-key-here'"
        echo ""
    fi

    # Ensure daily-earnings-data directory exists
    mkdir -p "$PROJECT_DIR/daily-earnings-data"

    # Run the daily earnings launcher
    echo "🚀 Launching daily earnings monitoring..."
    cd "$PROJECT_DIR" && ./gradlew dailyEarnings

    echo ""
    echo "✅ Daily earnings launcher completed"
    echo "📝 Check daily-earnings-data/ for log files"
}

# Main script logic
case "${1:-}" in
    --daemon)
        start_daemon
        ;;
    --stop)
        stop_daemon
        ;;
    --status)
        check_status
        ;;
    --schedule)
        setup_cron
        ;;
    --help)
        show_usage
        ;;
    "")
        run_once
        ;;
    *)
        echo "❌ Unknown option: $1"
        show_usage
        exit 1
        ;;
esac