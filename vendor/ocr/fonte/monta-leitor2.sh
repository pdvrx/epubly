#!/bin/bash
# Recompila o segundo leitor (vendor/ocr/segunda/leitor2.wasm e leitor2-r.wasm) e refaz os pesos (latino.bin.gz).
# Uso: ./monta-leitor2.sh <pasta do emsdk 4.0.15> [latino.onnx]     o .onnx (e python3 com onnx e numpy) só é preciso para refazer os pesos
set -e; cd $(dirname $0); source $1/emsdk_env.sh >/dev/null 2>&1; S=../segunda
F="-O3 -std=c++17 -fno-exceptions -fno-rtti -ffp-contract=off -DNDEBUG -sSTANDALONE_WASM --no-entry -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=32MB -sSTACK_SIZE=256KB"
em++ leitor2.cpp $F -msimd128 -o $S/leitor2.wasm; em++ leitor2.cpp $F -msimd128 -mrelaxed-simd -o $S/leitor2-r.wasm; chmod 644 $S/*.wasm
[ -n "$2" ] && { python3 converte-leitor2.py $2 $S/latino.bin; gzip -9 -n -f $S/latino.bin; }; ls -la $S
