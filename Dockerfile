# One image with all six toolchains: Bun + TypeScript, Python 3, Rust, Go, GHC, Java 21.
FROM oven/bun:1.4.4-debian AS bun
FROM golang:1.25-bookworm AS go
FROM rust:1-slim-bookworm AS rust
FROM eclipse-temurin:21-jdk AS java

FROM debian:bookworm-slim

# GHC (9.0) and Python (3.11) from Debian, plus gcc and libc headers, which rustc and ghc need to link.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ghc gcc libc6-dev python3 ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --create-home --uid 1000 dojo

COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
COPY --from=go /usr/local/go /usr/local/go
COPY --from=rust /usr/local/rustup /usr/local/rustup
COPY --from=rust /usr/local/cargo /usr/local/cargo
COPY --from=java /opt/java/openjdk /opt/java/openjdk

ENV RUSTUP_HOME=/usr/local/rustup \
    CARGO_HOME=/usr/local/cargo \
    JAVA_HOME=/opt/java/openjdk \
    CGO_ENABLED=0 \
    GOTOOLCHAIN=local \
    GOFLAGS=-buildvcs=false \
    PATH=/usr/local/cargo/bin:/usr/local/go/bin:/opt/java/openjdk/bin:$PATH

WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --production --frozen-lockfile
COPY server ./server
COPY harness ./harness
COPY exercises ./exercises
COPY public ./public
COPY scripts ./scripts

USER dojo
ENV HOST=0.0.0.0 PORT=3000 GOCACHE=/tmp/go-cache GOPATH=/tmp/go
EXPOSE 3000
CMD ["bun", "server/main.ts"]
