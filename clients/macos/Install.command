#!/bin/bash
# Double-click me (or right-click > Open the first time).
cd "$(dirname "$0")" || exit 1
bash ./install.sh
echo
read -n 1 -s -r -p "Press any key to close this window."
