#!/bin/sh
# Rebuild the Bible packs and the WebAssembly engine. The results are committed,
# so GitHub Actions never needs Rust. Run this only after editing engine/.
# Needs: rustup target add wasm32-unknown-unknown, and binaryen (wasm-opt).
set -e
cd "$(dirname "$0")"
: "${CARGO:=cargo}"
VERSION=1 # bump when a Bible's text changes; keep in step with src/lib/bible.ts
$CARGO test --release
rm -f ../public/bibles/*.bin && mkdir -p ../public/bibles
$CARGO run --release --features pack -- bibles ../public/bibles "$VERSION"
$CARGO build --release --lib --target wasm32-unknown-unknown
wasm-opt -O3 --enable-bulk-memory --enable-sign-ext --enable-mutable-globals --enable-nontrapping-float-to-int \
  target/wasm32-unknown-unknown/release/bible_engine.wasm -o ../src/lib/bible.wasm
ls -l ../src/lib/bible.wasm ../public/bibles
