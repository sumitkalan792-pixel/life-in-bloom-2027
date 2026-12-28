#!/bin/bash
cd "$(dirname "$0")" || exit 1
bash ./uninstall.sh
echo
read -n 1 -s -r -p "Press any key to close this window."
