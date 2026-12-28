#!/bin/sh
# Starts the game and opens it in your browser. Stop it with Ctrl+C.
cd "$(dirname "$0")" && PATH="$HOME/.local/node/bin:$PATH" exec npm run dev -- --open
