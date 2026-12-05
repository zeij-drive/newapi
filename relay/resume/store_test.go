package resume

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestStreamResumeReplaysEventsAfterClientDisconnect(t *testing.T) {
	gin.SetMode(gin.TestMode)
	clientContext, disconnect := context.WithCancel(context.Background())
	defer disconnect()

	store := NewStore()
	stream, err := store.Create(12, 34, clientContext, "")
	require.NoError(t, err)
	recorder := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(recorder)
	c.Request = httptest.NewRequest(http.MethodPost, "/v1/chat/completions", nil).WithContext(clientContext)
	writer := &responseWriter{ResponseWriter: c.Writer, stream: stream, clientCtx: clientContext}
	c.Writer = writer

	_, err = writer.Write([]byte("event: message\n"))
	require.NoError(t, err)
	_, err = writer.Write([]byte("data: first\n\n"))
	require.NoError(t, err)
	writer.Flush()
	assert.Equal(t, "id: 1\nevent: message\ndata: first\n\n", recorder.Body.String())

	disconnect()
	_, err = writer.Write([]byte("data: second\n\n"))
	require.NoError(t, err)
	stream.Complete()

	frames, complete, _, err := stream.FramesAfter(1)
	require.NoError(t, err)
	assert.True(t, complete)
	require.Len(t, frames, 1)
	assert.Equal(t, "id: 2\ndata: second\n\n", string(frames[0]))

	frames, complete, _, err = stream.FramesAfter(0)
	require.NoError(t, err)
	assert.True(t, complete)
	require.Len(t, frames, 2)
}

func TestStreamResumeScopesLookupToUserAndToken(t *testing.T) {
	store := NewStore()
	stream, err := store.Create(12, 34, context.Background(), "")
	require.NoError(t, err)

	_, err = store.Lookup(stream.id, 12, 34)
	require.NoError(t, err)
	_, err = store.Lookup(stream.id, 13, 34)
	assert.ErrorIs(t, err, ErrNotFound)
	_, err = store.Lookup(stream.id, 12, 35)
	assert.ErrorIs(t, err, ErrNotFound)
}

func TestStoreCreateUsesClientUUIDAndRejectsDuplicateIDs(t *testing.T) {
	store := NewStore()
	requestedID := "a2ef222a-3a9e-4e88-8c89-7da0b1c4c5d6"
	stream, err := store.Create(12, 34, context.Background(), requestedID)
	require.NoError(t, err)
	assert.Equal(t, requestedID, stream.id)

	_, err = store.Create(12, 34, context.Background(), requestedID)
	assert.ErrorIs(t, err, ErrDuplicate)
	_, err = store.Create(12, 34, context.Background(), "client-request-id")
	assert.ErrorIs(t, err, ErrInvalidID)
}

func TestServeReturnsOnlyEventsAfterLastEventID(t *testing.T) {
	gin.SetMode(gin.TestMode)
	previousStore := defaultStore
	defaultStore = NewStore()
	t.Cleanup(func() { defaultStore = previousStore })

	const responseID = "a2ef222a-3a9e-4e88-8c89-7da0b1c4c5d6"
	initialRecorder := httptest.NewRecorder()
	initial, _ := gin.CreateTestContext(initialRecorder)
	initial.Request = httptest.NewRequest(http.MethodPost, "/v1/chat/completions", nil)
	initial.Request.Header.Set(resumeIDHeader, responseID)
	stream, err := Begin(initial, 12, 34)
	require.NoError(t, err)
	writer := initial.Writer.(*responseWriter)
	_, err = writer.Write([]byte("data: first\n\n"))
	require.NoError(t, err)
	_, err = writer.Write([]byte("data: second\n\n"))
	require.NoError(t, err)
	RestoreWriter(initial, stream)
	stream.Complete()
	assert.Equal(t, responseID, initialRecorder.Header().Get(resumeIDHeader))

	engine := gin.New()
	engine.GET("/v1/resume/:id", func(c *gin.Context) { Serve(c, 12, 34) })
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/v1/resume/"+responseID, nil)
	request.Header.Set("Last-Event-ID", "1")
	engine.ServeHTTP(recorder, request)

	assert.Equal(t, http.StatusOK, recorder.Code)
	assert.Equal(t, "text/event-stream", recorder.Header().Get("Content-Type"))
	assert.Equal(t, "id: 2\ndata: second\n\n", recorder.Body.String())
}

func TestStreamResumeRejectsCursorOutsideCachedEvents(t *testing.T) {
	store := NewStore()
	stream, err := store.Create(12, 34, context.Background(), "")
	require.NoError(t, err)

	_, _, _, err = stream.FramesAfter(1)
	require.Error(t, err)
	assert.True(t, strings.Contains(err.Error(), "ahead of the response"))
}

func TestResponseWriterPreservesNonSSEResponses(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := NewStore()
	stream, err := store.Create(12, 34, context.Background(), "")
	require.NoError(t, err)
	recorder := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(recorder)
	writer := &responseWriter{ResponseWriter: c.Writer, stream: stream, clientCtx: context.Background()}

	_, err = writer.Write([]byte(`{"error":"upstream returned JSON"}`))
	require.NoError(t, err)
	assert.JSONEq(t, `{"error":"upstream returned JSON"}`, recorder.Body.String())
	_, _, _, err = stream.FramesAfter(0)
	assert.ErrorIs(t, err, ErrNotFound)
}

func TestStreamResumeDisablesCachingWhenResponseExceedsLimit(t *testing.T) {
	store := NewStore()
	store.maxBytes = 16
	stream, err := store.Create(12, 34, context.Background(), "")
	require.NoError(t, err)

	forwarded := stream.appendFrame([]byte("data: this response is larger than the configured cache limit\n\n"))
	assert.Contains(t, string(forwarded), "data: this response")
	_, _, _, err = stream.FramesAfter(0)
	assert.ErrorIs(t, err, ErrNotFound)
	assert.Zero(t, store.totalBytes)
}

func TestSSEFrameEndSupportsLineEndingStyles(t *testing.T) {
	assert.Equal(t, len("data: ok\n\n"), sseFrameEnd([]byte("data: ok\n\n")))
	assert.Equal(t, len("data: ok\r\n\r\n"), sseFrameEnd([]byte("data: ok\r\n\r\n")))
	assert.Zero(t, sseFrameEnd([]byte("data: partial\n")))
}
