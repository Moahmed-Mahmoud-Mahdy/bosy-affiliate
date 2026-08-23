#!/bin/bash
# Daemon script to keep next dev server running
cd /home/z/my-project

# Kill any existing instances
pkill -f "next dev" 2>/dev/null
pkill -f "next-server" 2>/dev/null
sleep 2

# Start the server with nohup, fully detached
nohup node node_modules/.bin/next dev -p 3000 > dev.log 2>&1 &
echo $! > /tmp/bosy-dev.pid

# Wait for it to be ready
for i in $(seq 1 20); do
  if curl -s -o /dev/null http://localhost:3000/ 2>/dev/null; then
    echo "Server ready (PID: $(cat /tmp/bosy-dev.pid))"
    exit 0
  fi
  sleep 1
done
echo "Server failed to start"
exit 1
