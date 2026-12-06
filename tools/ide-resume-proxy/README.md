# AI IDE request-resume proxy

This local OpenAI-compatible proxy adds new-api's resumable-stream headers to streamed Chat Completions and Completions requests. It keeps the original request running after the IDE disconnects. When the IDE retries the same request body with the same API key, the proxy replays the saved response and continues from the original upstream request instead of generating it again.

The proxy only binds to a loopback address. It forwards the API key supplied by the IDE and does not save credentials to disk.

## Run

Use Go 1.25.1 or newer from this directory:

```sh
go run ./cmd/ide-resume-proxy
```

The executable is fixed to `https://api.starrybest.com`; it has no upstream flag or environment override.

For a standalone executable:

```sh
go build -o ide-resume-proxy ./cmd/ide-resume-proxy
```

The default local address is `http://127.0.0.1:8790`.

## Configure an IDE

In an IDE's OpenAI-compatible provider settings, set:

- API base URL to `http://127.0.0.1:8790/v1`
- API key to the same new-api token used by the IDE
- Streaming on

This works with desktop AI IDEs that accept a custom OpenAI-compatible base URL, including Cursor, Continue, Cline/Roo Code, and similar clients. The proxy passes through `/v1/models` and `/v1/models/{model}` requests.

The IDE may send ordinary streaming Chat Completions or Completions requests. The proxy adds `X-NewAPI-Resume: true` and a generated `X-NewAPI-Resume-ID`, then resumes the same new-api request if its upstream stream connection is interrupted.

## Recovery behavior

If the IDE disconnects and retries the same POST with the same body and API key within two minutes, the proxy replays the response from the beginning to the IDE's new response stream. It then continues delivering any remaining events. The proxy correlates retries by endpoint, query, API key, canonicalized JSON body, and OpenAI organization/project headers.

Because compatible IDEs do not share a retry identifier, intentionally submitting an identical request with the same key and options within that window after a disconnected response is treated as a retry. Change the prompt or request options to create a distinct request.

The IDE must issue another HTTP request for the proxy to deliver the restored answer. If an IDE does not automatically retry a failed model request, use its normal Retry action after the network reconnects. IDEs that cannot use a custom OpenAI-compatible base URL cannot use this shared proxy.

The resume state is held in local memory. The IDE and proxy must stay on the same computer, and requests must reach the same new-api instance. Proxy restart, new-api restart, or load balancing the initial and resume requests to different new-api instances clears or loses resume state.

The proxy is limited to streamed `/v1/chat/completions` and `/v1/completions` requests. It rejects other POST routes. A response is resumable while running for up to 30 minutes. Completed responses are kept for up to two minutes. Per-response cache is capped at 16 MiB and total cache at 128 MiB.

## Verify

```sh
go test ./...
go vet ./...
```
