#!/bin/bash

# Configuration
PROMETHEUS_URL="http://localhost:9090"
ALERTS_API_ENDPOINT="/api/v1/alerts"
LOG_FILE="./alerts_log.txt"

# Get the current timestamp
TIMESTAMP=$(date +"%Y-%m-%d %H:%M:%S")

echo "--- Alert Dispatcher Run at $TIMESTAMP ---" >> "$LOG_FILE"

# Make the API call to Prometheus and filter for 'firing' state
ALERTS=$(curl -s "$PROMETHEUS_URL$ALERTS_API_ENDPOINT" | jq '.data.alerts[] | select(.state=="firing")')

if [ -z "$ALERTS" ]; then
    echo "No firing alerts found." >> "$LOG_FILE"
else
    echo "🚨 FIRING ALERTS DETECTED:" >> "$LOG_FILE"
    
    # Log the alert details
    echo "$ALERTS" | jq '.' >> "$LOG_FILE"
    echo "------------------------------------" >> "$LOG_FILE"
fi

echo "Alert dispatch complete. Check $LOG_FILE"