.PHONY: test build check

test:
	node verify.mjs

build:
	node schematic.mjs
	node build.mjs

check: build test
	git diff --exit-code -- index.html docs/WIRING.zh-TW.md results.json
