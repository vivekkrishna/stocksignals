#!/bin/bash

# Control script for Daily Earnings launchd automation

PLIST_MAIN="$HOME/Library/LaunchAgents/com.benzinga.dailyearnings.plist"
PLIST_KILL="$HOME/Library/LaunchAgents/com.benzinga.dailyearnings.kill.plist"

case "$1" in
    start)
        echo "🚀 Starting Daily Earnings automation..."
        launchctl load "$PLIST_MAIN"
        launchctl load "$PLIST_KILL"
        echo "✅ Automation started (3:55 AM - 8:10 PM PST)"
        ;;
    stop)
        echo "🛑 Stopping Daily Earnings automation..."
        launchctl unload "$PLIST_MAIN" 2>/dev/null || true
        launchctl unload "$PLIST_KILL" 2>/dev/null || true
        echo "✅ Automation stopped"
        ;;
    status)
        echo "📊 Daily Earnings Automation Status:"
        if launchctl list | grep -q "com.benzinga.dailyearnings"; then
            echo "✅ Main service: Running"
        else
            echo "❌ Main service: Not running"
        fi
        if launchctl list | grep -q "com.benzinga.dailyearnings.kill"; then
            echo "✅ Kill service: Running"
        else
            echo "❌ Kill service: Not running"
        fi
        ;;
    *)
        echo "Usage: $0 {start|stop|status}"
        echo ""
        echo "  start  - Load launchd services (3:55 AM start, 8:10 PM kill)"
        echo "  stop   - Unload launchd services"
        echo "  status - Show service status"
        exit 1
        ;;
esac