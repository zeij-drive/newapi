package proxy

import (
	"bufio"
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestRetryAfterClientDisconnectReplaysSameUpstreamResponse(t *testing.T) {
	const body = `{"model":"example","stream":true}`
	postStarted := make(chan struct{}, 2)
	continueUpstream := make(chan struct{})
	var postCount atomic.Int32

	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodGet {
			http.NotFound(w, r)
			return
		}
		postCount.Add(1)
		assert.Equal(t, "true", r.Header.Get(resumeHeader))
		assert.NotEmpty(t, r.Header.Get(resumeIDHeader))
		w.Header().Set("Content-Type", "text/event-stream")
		flusher := w.(http.Flusher)
		_, _ = io.WriteString(w, "id: 1\ndata: first\n\n")
		flusher.Flush()
		postStarted <- struct{}{}
		<-continueUpstream
		_, _ = io.WriteString(w, "id: 2\ndata: second\n\n")
		_, _ = io.WriteString(w, "id: 3\ndata: [DONE]\n\n")
		flusher.Flush()
	}))
	defer upstream.Close()

	ideProxy, err := newWithUpstream(upstream.URL)
	require.NoError(t, err)
	local := httptest.NewServer(ideProxy.Handler())
	defer local.Close()

	firstRequest, err := http.NewRequest(http.MethodPost, local.URL+"/v1/chat/completions", strings.NewReader(body))
	require.NoError(t, err)
	firstRequest.Header.Set("Authorization", "Bearer test-key")
	firstResponse, err := http.DefaultClient.Do(firstRequest)
	require.NoError(t, err)
	require.Equal(t, http.StatusOK, firstResponse.StatusCode)
	<-postStarted

	reader := bufio.NewReader(firstResponse.Body)
	firstFrame := readSSEFrame(t, reader)
	assert.Contains(t, string(firstFrame), "id: 1")
	assert.Contains(t, string(firstFrame), "data: first")
	require.NoError(t, firstResponse.Body.Close())

	key := requestKey(firstRequest, []byte(body))
	ideProxy.mu.Lock()
	sessions := ideProxy.byKey[key]
	var session *session
	if len(sessions) > 0 {
		session = sessions[len(sessions)-1]
	}
	ideProxy.mu.Unlock()
	require.NotNil(t, session)
	select {
	case <-session.detachedCh:
	case <-time.After(2 * time.Second):
		t.Fatal("proxy did not notice the disconnected IDE client")
	}

	secondRequest, err := http.NewRequest(http.MethodPost, local.URL+"/v1/chat/completions", strings.NewReader(body))
	require.NoError(t, err)
	secondRequest.Header.Set("Authorization", "Bearer test-key")
	responseReady := make(chan *http.Response, 1)
	requestFailed := make(chan error, 1)
	go func() {
		response, requestErr := http.DefaultClient.Do(secondRequest)
		if requestErr != nil {
			requestFailed <- requestErr
			return
		}
		responseReady <- response
	}()

	var resumedResponse *http.Response
	select {
	case resumedResponse = <-responseReady:
	case err = <-requestFailed:
		t.Fatalf("reconnected IDE request failed: %v", err)
	case <-time.After(2 * time.Second):
		t.Fatal("reconnected IDE request did not attach to the saved stream")
	}
	require.Equal(t, http.StatusOK, resumedResponse.StatusCode)
	assert.Equal(t, session.id, resumedResponse.Header.Get(resumeIDHeader))

	thirdRequest, err := http.NewRequest(http.MethodPost, local.URL+"/v1/chat/completions", strings.NewReader(body))
	require.NoError(t, err)
	thirdRequest.Header.Set("Authorization", "Bearer test-key")
	thirdResponseReady := make(chan *http.Response, 1)
	thirdRequestFailed := make(chan error, 1)
	go func() {
		response, requestErr := http.DefaultClient.Do(thirdRequest)
		if requestErr != nil {
			thirdRequestFailed <- requestErr
			return
		}
		thirdResponseReady <- response
	}()
	var thirdResponse *http.Response
	select {
	case thirdResponse = <-thirdResponseReady:
	case err = <-thirdRequestFailed:
		t.Fatalf("independent duplicate request failed: %v", err)
	case <-time.After(2 * time.Second):
		t.Fatal("independent duplicate request did not start")
	}
	<-postStarted
	assert.Equal(t, int32(2), postCount.Load(), "an active resumed client must not keep the old session marked detached")

	close(continueUpstream)
	defer resumedResponse.Body.Close()
	defer thirdResponse.Body.Close()

	replayed, err := io.ReadAll(resumedResponse.Body)
	require.NoError(t, err)
	assert.Contains(t, string(replayed), "id: 1\ndata: first")
	assert.Contains(t, string(replayed), "id: 2\ndata: second")
	assert.Contains(t, string(replayed), "id: 3\ndata: [DONE]")
	thirdBody, err := io.ReadAll(thirdResponse.Body)
	require.NoError(t, err)
	assert.Contains(t, string(thirdBody), "data: [DONE]")
	assert.Equal(t, int32(2), postCount.Load(), "the resumed session must keep its original POST and independent request")
}

func TestProxyRejectsNonLoopbackUpstreamConfiguration(t *testing.T) {
	for _, upstream := range []string{"file:///etc/passwd", "https://user:pass@example.com", "https://example.com/v1", "http://example.com?key=secret", "http://example.com"} {
		_, err := newWithUpstream(upstream)
		assert.Error(t, err, "upstream %q must be rejected", upstream)
	}
}

func TestProductionConstructorUsesStarryAPIOrigin(t *testing.T) {
	client, err := New()
	require.NoError(t, err)
	assert.Equal(t, NewAPIOrigin, client.upstream.String())
}

func TestNewUUIDv4ProducesValidVersionAndVariant(t *testing.T) {
	id, err := newUUIDv4()
	require.NoError(t, err)
	assert.Regexp(t, `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`, id)
}

func TestUpstreamConnectionBreakResumesWithLastReceivedEvent(t *testing.T) {
	const requestBody = `{"model":"example","stream":true}`
	var postCount atomic.Int32
	var resumeCount atomic.Int32
	var expectedResumeID atomic.Value
	var gotCursor atomic.Value

	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodGet {
			resumeCount.Add(1)
			gotCursor.Store(r.Header.Get("Last-Event-ID"))
			assert.Equal(t, expectedResumeID.Load(), strings.TrimPrefix(r.URL.Path, resumePathPrefix))
			w.Header().Set("Content-Type", "text/event-stream")
			_, _ = io.WriteString(w, "id: 2\ndata: second\n\nid: 3\ndata: [DONE]\n\n")
			return
		}

		postCount.Add(1)
		resumeID := r.Header.Get(resumeIDHeader)
		expectedResumeID.Store(resumeID)
		connection, buffer, err := w.(http.Hijacker).Hijack()
		assert.NoError(t, err)
		if err != nil {
			return
		}
		defer connection.Close()
		frame := []byte("id: 1\ndata: first\n\n")
		_, _ = fmt.Fprintf(buffer, "HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nTransfer-Encoding: chunked\r\nConnection: keep-alive\r\n\r\n%x\r\n", len(frame))
		_, _ = buffer.Write(frame)
		_, _ = buffer.WriteString("\r\n")
		_ = buffer.Flush()
	}))
	defer upstream.Close()

	ideProxy, err := newWithUpstream(upstream.URL)
	require.NoError(t, err)
	local := httptest.NewServer(ideProxy.Handler())
	defer local.Close()
	request, err := http.NewRequest(http.MethodPost, local.URL+"/v1/chat/completions", strings.NewReader(requestBody))
	require.NoError(t, err)
	request.Header.Set("Authorization", "Bearer test-key")
	response, err := http.DefaultClient.Do(request)
	require.NoError(t, err)
	require.Equal(t, http.StatusOK, response.StatusCode)
	body, err := io.ReadAll(response.Body)
	require.NoError(t, err)
	require.NoError(t, response.Body.Close())

	assert.Contains(t, string(body), "id: 1\ndata: first")
	assert.Contains(t, string(body), "id: 2\ndata: second")
	assert.Contains(t, string(body), "id: 3\ndata: [DONE]")
	assert.Equal(t, int32(1), postCount.Load())
	assert.Equal(t, int32(1), resumeCount.Load())
	assert.Equal(t, "1", gotCursor.Load())
}

func TestLostInitialResponseHeadersRecoverByResumeID(t *testing.T) {
	const requestBody = `{"model":"example","stream":true}`
	var postCount atomic.Int32
	var resumeCount atomic.Int32
	var savedResumeID atomic.Value
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodGet {
			resumeCount.Add(1)
			assert.Equal(t, resumePathPrefix+savedResumeID.Load().(string), r.URL.Path)
			w.Header().Set("Content-Type", "text/event-stream")
			_, _ = io.WriteString(w, "id: 1\ndata: recovered\n\nid: 2\ndata: [DONE]\n\n")
			return
		}
		postCount.Add(1)
		savedResumeID.Store(r.Header.Get(resumeIDHeader))
		connection, _, err := w.(http.Hijacker).Hijack()
		assert.NoError(t, err)
		if err == nil {
			_ = connection.Close()
		}
	}))
	defer upstream.Close()

	ideProxy, err := newWithUpstream(upstream.URL)
	require.NoError(t, err)
	local := httptest.NewServer(ideProxy.Handler())
	defer local.Close()
	request, err := http.NewRequest(http.MethodPost, local.URL+"/v1/chat/completions", strings.NewReader(requestBody))
	require.NoError(t, err)
	request.Header.Set("Authorization", "Bearer test-key")
	response, err := http.DefaultClient.Do(request)
	require.NoError(t, err)
	require.Equal(t, http.StatusOK, response.StatusCode)
	body, err := io.ReadAll(response.Body)
	require.NoError(t, err)
	require.NoError(t, response.Body.Close())
	assert.Contains(t, string(body), "data: recovered")
	assert.Contains(t, string(body), "data: [DONE]")
	assert.Equal(t, int32(1), postCount.Load())
	assert.Equal(t, int32(1), resumeCount.Load())
}

func TestConcurrentIdenticalRequestsAreNotCoalesced(t *testing.T) {
	const body = `{"model":"example","stream":true}`
	started := make(chan struct{}, 2)
	release := make(chan struct{})
	var postCount atomic.Int32
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		postCount.Add(1)
		w.Header().Set("Content-Type", "text/event-stream")
		flusher := w.(http.Flusher)
		_, _ = io.WriteString(w, "id: 1\ndata: first\n\n")
		flusher.Flush()
		started <- struct{}{}
		<-release
		_, _ = io.WriteString(w, "id: 2\ndata: [DONE]\n\n")
		flusher.Flush()
	}))
	defer upstream.Close()

	ideProxy, err := newWithUpstream(upstream.URL)
	require.NoError(t, err)
	local := httptest.NewServer(ideProxy.Handler())
	defer local.Close()
	makeRequest := func() *http.Request {
		request, requestErr := http.NewRequest(http.MethodPost, local.URL+"/v1/chat/completions", strings.NewReader(body))
		require.NoError(t, requestErr)
		request.Header.Set("Authorization", "Bearer test-key")
		return request
	}
	first, err := http.DefaultClient.Do(makeRequest())
	require.NoError(t, err)
	<-started
	second, err := http.DefaultClient.Do(makeRequest())
	require.NoError(t, err)
	<-started
	assert.Equal(t, int32(2), postCount.Load())
	close(release)
	defer first.Body.Close()
	defer second.Body.Close()
	firstBody, err := io.ReadAll(first.Body)
	require.NoError(t, err)
	secondBody, err := io.ReadAll(second.Body)
	require.NoError(t, err)
	assert.Contains(t, string(firstBody), "data: [DONE]")
	assert.Contains(t, string(secondBody), "data: [DONE]")

	third, err := http.DefaultClient.Do(makeRequest())
	require.NoError(t, err)
	defer third.Body.Close()
	thirdBody, err := io.ReadAll(third.Body)
	require.NoError(t, err)
	assert.Contains(t, string(thirdBody), "data: [DONE]")
	assert.Equal(t, int32(3), postCount.Load(), "a completed request with the same body must start a fresh generation")
}

func TestCleanEOFWithoutDoneConfirmsThroughResumeEndpoint(t *testing.T) {
	const requestBody = `{"model":"example","stream":true}`
	var postCount atomic.Int32
	var resumeCount atomic.Int32
	var lastCursor atomic.Value
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodGet {
			resumeCount.Add(1)
			lastCursor.Store(r.Header.Get("Last-Event-ID"))
			w.Header().Set("Content-Type", "text/event-stream")
			_, _ = io.WriteString(w, "id: 2\ndata: [DONE]\n\n")
			return
		}
		postCount.Add(1)
		w.Header().Set("Content-Type", "text/event-stream")
		_, _ = io.WriteString(w, "id: 1\ndata: first\n\n")
	}))
	defer upstream.Close()

	ideProxy, err := newWithUpstream(upstream.URL)
	require.NoError(t, err)
	local := httptest.NewServer(ideProxy.Handler())
	defer local.Close()
	request, err := http.NewRequest(http.MethodPost, local.URL+"/v1/chat/completions", strings.NewReader(requestBody))
	require.NoError(t, err)
	request.Header.Set("Authorization", "Bearer test-key")
	response, err := http.DefaultClient.Do(request)
	require.NoError(t, err)
	body, err := io.ReadAll(response.Body)
	require.NoError(t, err)
	require.NoError(t, response.Body.Close())
	assert.Contains(t, string(body), "data: first")
	assert.Contains(t, string(body), "data: [DONE]")
	assert.Equal(t, int32(1), postCount.Load())
	assert.Equal(t, int32(1), resumeCount.Load())
	assert.Equal(t, "1", lastCursor.Load())
}

func TestAllowedPathsLimitProxyToModelListingAndTextCompletions(t *testing.T) {
	assert.True(t, allowedPath("/v1/models", http.MethodGet))
	assert.True(t, allowedPath("/v1/chat/completions", http.MethodPost))
	assert.True(t, allowedPath("/v1/completions", http.MethodPost))
	assert.False(t, allowedPath("/v1/responses", http.MethodPost))
	assert.False(t, allowedPath("/admin", http.MethodGet))
}

func readSSEFrame(t *testing.T, reader *bufio.Reader) []byte {
	t.Helper()
	var frame bytes.Buffer
	for {
		line, err := reader.ReadBytes('\n')
		require.NoError(t, err)
		frame.Write(line)
		if strings.TrimSpace(string(line)) == "" {
			return frame.Bytes()
		}
	}
}

func ExampleNew() {
	client, err := New()
	if err != nil {
		fmt.Println("invalid URL")
		return
	}
	fmt.Println(client != nil)
	// Output: true
}

func TestStreamRequestRequiresBooleanTrue(t *testing.T) {
	assert.True(t, isStreamRequest([]byte(`{"stream":true}`)))
	assert.True(t, isStreamRequest([]byte(`{"model":"x", "stream": true}`)))
	assert.False(t, isStreamRequest([]byte(`{"stream":false}`)))
	assert.False(t, isStreamRequest([]byte(`{"metadata":"\"stream\":true"}`)))
}

func TestSessionRetryPreservesAuthorizationScopeInFingerprint(t *testing.T) {
	request := httptest.NewRequest(http.MethodPost, "/v1/chat/completions", nil)
	request.Header.Set("Authorization", "Bearer one")
	first := requestKey(request, []byte(`{"stream":true}`))
	request.Header.Set("Authorization", "Bearer two")
	second := requestKey(request, []byte(`{"stream":true}`))
	assert.NotEqual(t, first, second)

	request.Header.Set("Authorization", "Bearer one")
	request.URL.RawQuery = "temperature=0.5"
	assert.NotEqual(t, first, requestKey(request, []byte(`{"stream":true}`)))
	request.URL.RawQuery = ""
	request.Header.Set("OpenAI-Organization", "org-two")
	assert.NotEqual(t, first, requestKey(request, []byte(`{"stream":true}`)))
}

func TestCleanupLoopStopsOnContextCancellation(t *testing.T) {
	client, err := newWithUpstream("http://127.0.0.1:3000")
	require.NoError(t, err)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	client.CleanupLoop(ctx)
}
