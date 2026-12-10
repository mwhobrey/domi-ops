# Disposable synthetic fixture only. Upstream no longer serves its Docker Hub image.
FROM golang:1.25-alpine AS build
WORKDIR /source
ADD --checksum=sha256:8819e3e7817e46b7b3798f8f200ead208562e571563c2e040352378031abe9f2 https://codeload.github.com/minio/minio/tar.gz/07c3a429bfed433e49018cb0f78a52145d4bedeb /tmp/minio.tar.gz
RUN tar -xzf /tmp/minio.tar.gz --strip-components=1 -C /source
ENV CGO_ENABLED=0 GOTOOLCHAIN=local GOMAXPROCS=2
RUN go build -mod=readonly -p=2 -trimpath -ldflags='-s -w' -o /minio .

FROM alpine:3.22
COPY --from=build /minio /usr/local/bin/minio
COPY --from=build /source/LICENSE /licenses/minio-LICENSE
ENV MINIO_BROWSER=off MINIO_UPDATE=off
ENTRYPOINT ["minio"]
