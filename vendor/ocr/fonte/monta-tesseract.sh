#!/bin/bash
# Recompila os dois núcleos rápidos do Tesseract (vendor/ocr/tesseract-core-simd-lstm.wasm.js e -relaxedsimd-lstm.wasm.js).
# Uso: ./monta-tesseract.sh <pasta de trabalho vazia>      (Linux, git, cmake, make; baixa tudo do GitHub; ~10 min)
# Fontes: naptha/tesseract.js-core v7.0.0 (acffef2b66eb44a31df297e11d905f4b39001068), que traz
#   tesseract  2a9c1c49c360462733c386d2a44fcd22c4e21411 (Balearica/tesseract)   leptonica 4af068b56a9674da915debea4ed7e1b9885b17e8   openlibm ae2d91698508701c83cab83714d42a1146dccf85
# emsdk 4.0.15. -ffp-contract=off é obrigatório: sem ele as contas mudam na última casa e a leitura deixa de ser igual à do núcleo oficial.
set -e; AQUI=$(cd $(dirname $0) && pwd); T=$(realpath $1); cd $T; F="-O3 -msimd128 -DNDEBUG -ffp-contract=off -ffile-prefix-map=$T/="; J=${J:-2}
[ -d emsdk ] || git clone -q https://github.com/emscripten-core/emsdk; (cd emsdk && ./emsdk install 4.0.15 && ./emsdk activate 4.0.15) >/dev/null; source emsdk/emsdk_env.sh >/dev/null 2>&1
if [ ! -d nucleo ]; then git clone -q https://github.com/naptha/tesseract.js-core nucleo; cd nucleo; git checkout -q acffef2b66eb44a31df297e11d905f4b39001068; git config -f .gitmodules --get-regexp 'url$' | sed 's/git@github.com:/https:\/\/github.com\//' | while read k u; do git config -f .gitmodules $k $u; done
  git submodule sync -q; git submodule update -q --init third_party/tesseract third_party/leptonica third_party/openlibm; git -C third_party/tesseract apply $AQUI/tesseract.patch; git -C third_party/leptonica apply $AQUI/leptonica.patch; cd ..; fi
R=$T/nucleo; TS=$R/third_party/tesseract; B=$T/b; D=$B/dep; mkdir -p $B/lept $B/tess $B/rx $D/lib
[ -f $D/lib/libopenlibm.a ] || { rm -rf $B/olm; cp -r $R/third_party/openlibm $B/olm; emmake make -C $B/olm ARCH=wasm32 prefix=$D install-static -j$J > $B/olm.log 2>&1; }
cd $B/lept; X=""; for l in GIF JPEG PNG TIFF ZLIB PkgConfig; do X="$X -DCMAKE_DISABLE_FIND_PACKAGE_$l=1"; done   # o site só entrega imagem PGM: os outros formatos ficam de fora
emcmake cmake $R/third_party/leptonica -DCMAKE_BUILD_TYPE=None -DCMAKE_C_FLAGS="$F -DMINIMUM_SEVERITY=4" -DBUILD_SHARED_LIBS=OFF -DCMAKE_INSTALL_PREFIX=$D -DLIBWEBP_SUPPORT=OFF -DOPENJPEG_SUPPORT=OFF $X > ../lept.log 2>&1; emmake make install -j$J >> ../lept.log 2>&1
cd $B/tess; emcmake cmake $TS -DCMAKE_BUILD_TYPE=None -DCMAKE_CXX_FLAGS="$F" -DCMAKE_PREFIX_PATH=$D -DLeptonica_DIR=$B/lept -DOPENMP_BUILD=OFF -DBUILD_TRAINING_TOOLS=OFF -DGRAPHICS_DISABLED=ON -DWASM_BUILD=ON -DHAVE_SSE4_1=1 -DHAVE_AVX=0 -DHAVE_AVX2=0 -DDISABLED_LEGACY_ENGINE=1 -DDISABLE_ARCHIVE=ON -DDISABLE_CURL=ON -DDISABLE_TIFF=ON > ../tess.log 2>&1; emmake make libtesseract -j$J >> ../tess.log 2>&1
I="-I$TS/include -I$B/tess/include"; for d in ccmain ccstruct ccutil dict arch viewer lstm classify; do I="$I -I$TS/src/$d"; done; I="$I -I$D/include -I$D/include/leptonica -I$R/javascript/src"
liga() { emcc $F $1 -std=c++17 $I $R/javascript/src/wrapper.cpp $3 $D/lib/libleptonica.a $D/lib/libopenlibm.a -sALLOW_MEMORY_GROWTH=1 -sMODULARIZE=1 -sINVOKE_RUN=0 -sERROR_ON_UNDEFINED_SYMBOLS=0 -sEXPORTED_FUNCTIONS=_pixDestroy,_boxaDestroy,_pixaDestroy,_ptaDestroy,_pixReadMem,_pixReadHeaderMem,_malloc,_free -sEXPORTED_RUNTIME_METHODS=FS,setValue,getValue --post-js $R/javascript/glue.js --post-js $R/javascript/anterior.js -sSINGLE_FILE=1 -sEXPORT_NAME=TesseractCore -o $T/$2 2>/dev/null; }
liga "" tesseract-core-simd-lstm.wasm.js $B/tess/libtesseract.a
# versão "relaxed": troca só os arquivos de contas (arch) pelos que usam o produto escalar de 8 bits do processador
cd $B/rx; INC=$(tr -d '"' < $B/tess/CMakeFiles/libtesseract.dir/includes_CXX.rsp); DEF=$(grep -h CXX_DEFINES $B/tess/CMakeFiles/libtesseract.dir/flags.make | sed 's/CXX_DEFINES = //'); O=""
SA="-DSSE4_1 -D__AVX2__ -D__AVX__ -mrelaxed-simd -mavx -mavx2 -msse -msse2 -msse3 -msse4 -msse4.1 -msse4.2 -Wno-argument-outside-range -DHAVE_AVX -DHAVE_AVX2 -DHAVE_SSE4_1 -DFAST_FLOAT"
for f in simddetect intsimdmatrix intsimdmatrixsse dotproduct dotproductsse dotproductavx intsimdmatrixavx2; do em++ $F $SA -std=c++17 $DEF $INC -c $TS/src/arch_sse/$f.cpp -o $f.o; O="$O $f.o"; done
cp $B/tess/libtesseract.a lib.a; emar d lib.a simddetect.cpp.o intsimdmatrix.cpp.o intsimdmatrixsse.cpp.o dotproduct.cpp.o dotproductsse.cpp.o
liga -mrelaxed-simd tesseract-core-relaxedsimd-lstm.wasm.js "$O lib.a"; ls -la $T/*.js; sha256sum $T/*.js
