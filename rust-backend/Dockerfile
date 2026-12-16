# Stage 1: Build optimized Rust release binary
FROM rust:slim-bookworm AS builder

WORKDIR /build

RUN apt-get update && apt-get install -y --no-install-recommends \
    pkg-config \
    libssl-dev \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY Cargo.toml Cargo.lock ./
COPY data ./data
COPY src ./src

RUN cargo build --release

# Stage 2: Minimal runtime image with Litestream (Tigris S3 SQLite replication)
FROM debian:bookworm-slim AS runtime

ARG TARGETARCH=amd64
ENV LITESTREAM_VERSION=v0.3.13

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && curl -fsSL "https://github.com/benbjohnson/litestream/releases/download/${LITESTREAM_VERSION}/litestream-${LITESTREAM_VERSION}-linux-${TARGETARCH}.tar.gz" \
      | tar -xz -C /usr/local/bin litestream \
    && chmod +x /usr/local/bin/litestream \
    && apt-get purge -y --auto-remove curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /build/target/release/newgroup-rust-backend /app/newgroup-rust-backend
COPY litestream.yml /app/litestream.yml
COPY entrypoint.sh /app/entrypoint.sh

RUN chmod +x /app/entrypoint.sh && mkdir -p /data

ENV PORT=8080
ENV DATABASE_PATH=/data/newgroup.db
ENV RUST_LOG=newgroup_rust_backend=info,tower_http=info

EXPOSE 8080

ENTRYPOINT ["/app/entrypoint.sh"]
