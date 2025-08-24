#!/bin/bash

# Setup macOS launchd automation for Daily Earnings
# Creates launchd plist to start DailyEarnings.kt at 3:55 AM PST and kill at 8:10 PM PST

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
PLIST_FILE="$HOME/Library/LaunchAgents/com.benzinga.dailyearnings.plist"

echo "🔧 Setting up macOS launchd automation..."
echo "📁 Project: $PROJECT_DIR"

# Check for API key
if [ -z "$BENZINGA_API_KEY" ]; then
    echo "⚠️  BENZINGA_API_KEY not set. Please export it first."
    exit 1
fi

# Create plist file
cat > "$PLIST_FILE" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.benzinga.dailyearnings</string>
    
    <key>ProgramArguments</key>
    <array>
        <string>$PROJECT_DIR/gradlew</string>
        <string>dailyEarnings</string>
    </array>
    
    <key>WorkingDirectory</key>
    <string>$PROJECT_DIR</string>
    
    <key>StartCalendarInterval</key>
    <dict>
        <key>Hour</key>
        <integer>3</integer>
        <key>Minute</key>
        <integer>55</integer>
    </dict>
    
    <key>StandardOutPath</key>
    <string>$PROJECT_DIR/daily-earnings-data/launchd.out</string>
    
    <key>StandardErrorPath</key>
    <string>$PROJECT_DIR/daily-earnings-data/launchd.err</string>
    
    <key>EnvironmentVariables</key>
    <dict>
        <key>BENZINGA_API_KEY</key>
        <string>$BENZINGA_API_KEY</string>
        <key>TZ</key>
        <string>America/Los_Angeles</string>
    </dict>
    
    <key>RunAtLoad</key>
    <false/>
</dict>
</plist>
EOF

# Create kill plist
cat > "$HOME/Library/LaunchAgents/com.benzinga.dailyearnings.kill.plist" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.benzinga.dailyearnings.kill</string>
    
    <key>ProgramArguments</key>
    <array>
        <string>/usr/bin/pkill</string>
        <string>-f</string>
        <string>dailyEarnings</string>
    </array>
    
    <key>StartCalendarInterval</key>
    <dict>
        <key>Hour</key>
        <integer>20</integer>
        <key>Minute</key>
        <integer>10</integer>
    </dict>
    
    <key>EnvironmentVariables</key>
    <dict>
        <key>TZ</key>
        <string>America/Los_Angeles</string>
    </dict>
</dict>
</plist>
EOF

# Ensure directories exist
mkdir -p "$PROJECT_DIR/daily-earnings-data"
mkdir -p "$HOME/Library/LaunchAgents"

echo "✅ Created launchd plist files"
echo "   Start: 3:55 AM PST daily"
echo "   Kill:  8:10 PM PST daily"
echo "   Logs:  $PROJECT_DIR/daily-earnings-data/"
echo ""
echo "To activate:"
echo "  launchctl load ~/Library/LaunchAgents/com.benzinga.dailyearnings.plist"
echo "  launchctl load ~/Library/LaunchAgents/com.benzinga.dailyearnings.kill.plist"