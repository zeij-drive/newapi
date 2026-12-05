package resume

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	relayconstant "github.com/QuantumNous/new-api/relay/constant"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

const (
	RequestHeader        = "X-NewAPI-Resume"
	resumeIDHeader       = "X-NewAPI-Resume-ID"
	resumeURLHeader      = "X-NewAPI-Resume-URL"
	resumeContextKey     = "newapi_resume_stream"
	resumeTTL            = 10 * time.Minute
	resumeActiveLifetime = 30 * time.Minute
	resumePingInterval   = 15 * time.Second
	maxResumeStreams     = 256
	maxResumeBytes       = 16 << 20
	maxResumeTotalBytes  = 128 << 20
	maxResumeEventBytes  = 8 << 20
)

var (
	ErrNotFound  = errors.New("resumable response not found")
	ErrStoreFull = errors.New("resumable response store is full")
	ErrDuplicate = errors.New("resumable response ID already exists")
	ErrInvalidID = errors.New("resumable response ID must be a UUID v4")
)

type event struct {
	frame []byte
}

type Stream struct {
	store       *Store
	id          string
	ownerID     int
	tokenID     int
	clientCtx   context.Context
	createdAt   time.Time
	expiresAt   time.Time
	events      []event
	byteCount   int
	complete    bool
	unavailable bool
	notify      chan struct{}
	timer       *time.Timer
}

type Store struct {
	mu         sync.Mutex
	streams    map[string]*Stream
	totalBytes int
	maxBytes   int
	maxTotal   int
	maxStreams int
}

var defaultStore = NewStore()

func NewStore() *Store {
	return &Store{
		streams:    make(map[string]*Stream),
		maxBytes:   maxResumeBytes,
		maxTotal:   maxResumeTotalBytes,
		maxStreams: maxResumeStreams,
	}
}

func Begin(c *gin.Context, ownerID, tokenID int) (*Stream, error) {
	if c == nil || c.Request == nil || ownerID <= 0 || tokenID <= 0 {
		return nil, errors.New("resumable response requires an authenticated API token")
	}
	stream, err := defaultStore.Create(ownerID, tokenID, c.Request.Context(), c.GetHeader(resumeIDHeader))
	if err != nil {
		return nil, err
	}
	writer := &responseWriter{
		ResponseWriter: c.Writer,
		stream:         stream,
		clientCtx:      stream.clientCtx,
	}
	c.Writer = writer
	c.Set(resumeContextKey, stream)
	c.Writer.Header().Set(resumeIDHeader, stream.id)
	c.Writer.Header().Set(resumeURLHeader, "/v1/resume/"+stream.id)
	return stream, nil
}

func Requested(request *http.Request) bool {
	return request != nil && (strings.EqualFold(strings.TrimSpace(request.Header.Get(RequestHeader)), "true") || strings.TrimSpace(request.Header.Get(resumeIDHeader)) != "")
}

func SupportsRequest(request *http.Request) bool {
	if request == nil || request.Method != http.MethodPost {
		return false
	}
	mode := relayconstant.Path2RelayMode(request.URL.Path)
	return mode == relayconstant.RelayModeChatCompletions || mode == relayconstant.RelayModeCompletions
}

func DetachedContext(clientContext context.Context) (context.Context, context.CancelFunc) {
	return context.WithTimeout(context.WithoutCancel(clientContext), resumeActiveLifetime)
}

func ClientContext(c *gin.Context) context.Context {
	if c != nil {
		if stream, ok := c.Get(resumeContextKey); ok {
			if resumable, valid := stream.(*Stream); valid {
				return resumable.clientCtx
			}
		}
		if c.Request != nil {
			return c.Request.Context()
		}
	}
	return context.Background()
}

func IsEnabled(c *gin.Context) bool {
	if c == nil {
		return false
	}
	_, ok := c.Get(resumeContextKey)
	return ok
}

func (s *Stream) Complete() {
	s.store.mu.Lock()
	defer s.store.mu.Unlock()
	if s.unavailable || s.complete {
		return
	}
	s.complete = true
	s.expiresAt = time.Now().Add(resumeTTL)
	s.signalLocked()
	s.timer.Reset(resumeTTL)
}

func Abort(c *gin.Context, s *Stream) {
	if s == nil {
		return
	}
	s.store.mu.Lock()
	defer s.store.mu.Unlock()
	s.store.removeLocked(s)
	s.signalLocked()
	if c != nil {
		if writer, ok := c.Writer.(*responseWriter); ok && writer.stream == s {
			c.Writer = writer.ResponseWriter
		}
	}
}

func RestoreWriter(c *gin.Context, s *Stream) {
	if c == nil || s == nil {
		return
	}
	if writer, ok := c.Writer.(*responseWriter); ok && writer.stream == s {
		writer.flushPending()
		c.Writer = writer.ResponseWriter
	}
}

func Serve(c *gin.Context, ownerID, tokenID int) {
	if ownerID <= 0 || tokenID <= 0 {
		writeNotFound(c)
		return
	}
	var lastEventID uint64
	cursor := c.GetHeader("Last-Event-ID")
	if cursor == "" {
		cursor = c.Query("after")
	}
	if cursor != "" {
		parsed, err := strconv.ParseUint(cursor, 10, 64)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{"message": "Invalid Last-Event-ID"}})
			return
		}
		lastEventID = parsed
	}

	stream, err := defaultStore.Lookup(c.Param("id"), ownerID, tokenID)
	if err != nil {
		writeNotFound(c)
		return
	}
	if _, _, _, err := stream.FramesAfter(lastEventID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{"message": "Last-Event-ID is outside the available response"}})
		return
	}

	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache, no-store")
	c.Header("X-Accel-Buffering", "no")
	c.Status(http.StatusOK)
	flusher, ok := c.Writer.(http.Flusher)
	if !ok {
		return
	}
	pingTicker := time.NewTicker(resumePingInterval)
	defer pingTicker.Stop()

	for {
		frames, complete, notify, err := stream.FramesAfter(lastEventID)
		if err != nil {
			return
		}
		for _, frame := range frames {
			if _, err := c.Writer.Write(frame); err != nil {
				return
			}
			flusher.Flush()
			lastEventID++
		}
		if complete {
			return
		}
		select {
		case <-c.Request.Context().Done():
			return
		case <-notify:
		case <-pingTicker.C:
			if _, err := c.Writer.Write([]byte(": PING\n\n")); err != nil {
				return
			}
			flusher.Flush()
		}
	}
}

func (s *Store) Create(ownerID, tokenID int, clientCtx context.Context, requestedID string) (*Stream, error) {
	if ownerID <= 0 || tokenID <= 0 || clientCtx == nil {
		return nil, errors.New("invalid resumable response owner")
	}
	id := strings.TrimSpace(requestedID)
	if id == "" {
		generatedID, err := uuid.NewRandom()
		if err != nil {
			return nil, fmt.Errorf("generate resumable response ID: %w", err)
		}
		id = generatedID.String()
	} else {
		parsedID, err := uuid.Parse(id)
		if err != nil || parsedID.Version() != 4 || parsedID.Variant() != uuid.RFC4122 {
			return nil, ErrInvalidID
		}
		id = parsedID.String()
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	s.evictCompletedLocked(time.Now(), nil)
	if _, exists := s.streams[id]; exists {
		return nil, ErrDuplicate
	}
	for len(s.streams) >= s.maxStreams {
		if !s.evictOldestCompletedLocked(nil) {
			return nil, ErrStoreFull
		}
	}

	now := time.Now()
	stream := &Stream{
		store:     s,
		id:        id,
		ownerID:   ownerID,
		tokenID:   tokenID,
		clientCtx: clientCtx,
		createdAt: now,
		expiresAt: now.Add(resumeActiveLifetime),
		notify:    make(chan struct{}),
	}
	stream.timer = time.AfterFunc(resumeActiveLifetime, func() {
		stream.expire()
	})
	s.streams[stream.id] = stream
	return stream, nil
}

func (s *Store) Lookup(id string, ownerID, tokenID int) (*Stream, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.evictCompletedLocked(time.Now(), nil)
	stream, ok := s.streams[id]
	if !ok || stream.ownerID != ownerID || stream.tokenID != tokenID || stream.unavailable {
		return nil, ErrNotFound
	}
	return stream, nil
}

func (s *Stream) FramesAfter(lastEventID uint64) ([][]byte, bool, <-chan struct{}, error) {
	s.store.mu.Lock()
	defer s.store.mu.Unlock()
	if s.unavailable || s.store.streams[s.id] != s {
		return nil, true, nil, ErrNotFound
	}
	if lastEventID > uint64(len(s.events)) {
		return nil, true, nil, fmt.Errorf("resume cursor is ahead of the response")
	}
	frames := make([][]byte, 0, len(s.events)-int(lastEventID))
	for _, cached := range s.events[lastEventID:] {
		frames = append(frames, bytes.Clone(cached.frame))
	}
	return frames, s.complete, s.notify, nil
}

func (s *Stream) appendFrame(frame []byte) []byte {
	if isSSEComment(frame) {
		return frame
	}

	s.store.mu.Lock()
	defer s.store.mu.Unlock()
	if s.unavailable || s.complete || s.store.streams[s.id] != s {
		return frame
	}
	if len(frame) > s.store.maxBytes || s.byteCount+len(frame) > s.store.maxBytes {
		s.store.markUnavailableLocked(s)
		return frame
	}
	if s.store.totalBytes+len(frame) > s.store.maxTotal {
		s.store.evictOldestCompletedLocked(s)
	}
	if s.store.totalBytes+len(frame) > s.store.maxTotal {
		s.store.markUnavailableLocked(s)
		return frame
	}

	sequence := uint64(len(s.events) + 1)
	framed := make([]byte, 0, len(frame)+24)
	framed = append(framed, "id: "...)
	framed = strconv.AppendUint(framed, sequence, 10)
	framed = append(framed, '\n')
	framed = append(framed, frame...)
	s.events = append(s.events, event{frame: framed})
	s.byteCount += len(framed)
	s.store.totalBytes += len(framed)
	s.signalLocked()
	return framed
}

func (s *Stream) signalLocked() {
	close(s.notify)
	s.notify = make(chan struct{})
}

func (s *Stream) expire() {
	s.store.mu.Lock()
	defer s.store.mu.Unlock()
	if time.Now().Before(s.expiresAt) {
		s.timer.Reset(time.Until(s.expiresAt))
		return
	}
	s.store.removeLocked(s)
	s.signalLocked()
}

func (s *Store) markUnavailableLocked(stream *Stream) {
	stream.unavailable = true
	stream.complete = true
	s.totalBytes -= stream.byteCount
	stream.events = nil
	stream.byteCount = 0
	stream.expiresAt = time.Now().Add(resumeTTL)
	stream.signalLocked()
	stream.timer.Reset(resumeTTL)
}

func (s *Store) removeLocked(stream *Stream) {
	if s.streams[stream.id] != stream {
		return
	}
	delete(s.streams, stream.id)
	s.totalBytes -= stream.byteCount
	stream.byteCount = 0
	stream.events = nil
	stream.unavailable = true
	if stream.timer != nil {
		stream.timer.Stop()
	}
}

func (s *Store) evictCompletedLocked(now time.Time, except *Stream) {
	for _, stream := range s.streams {
		if stream != except && stream.complete && !now.Before(stream.expiresAt) {
			s.removeLocked(stream)
		}
	}
}

func (s *Store) evictOldestCompletedLocked(except *Stream) bool {
	var oldest *Stream
	for _, stream := range s.streams {
		if stream == except || !stream.complete {
			continue
		}
		if oldest == nil || stream.createdAt.Before(oldest.createdAt) {
			oldest = stream
		}
	}
	if oldest == nil {
		return false
	}
	s.removeLocked(oldest)
	return true
}

func writeNotFound(c *gin.Context) {
	c.JSON(http.StatusNotFound, gin.H{"error": gin.H{"message": "Resumable response not found"}})
}

func isSSEComment(frame []byte) bool {
	return strings.HasPrefix(strings.TrimSpace(string(frame)), ":")
}

type responseWriter struct {
	gin.ResponseWriter
	stream       *Stream
	clientCtx    context.Context
	pending      []byte
	disconnected bool
	passThrough  bool
}

func (w *responseWriter) Write(data []byte) (int, error) {
	if w.passThrough {
		w.forward(data)
		return len(data), nil
	}
	w.pending = append(w.pending, data...)
	for {
		end := sseFrameEnd(w.pending)
		if end == 0 {
			if !isSSEPrefix(w.pending) || len(w.pending) > maxResumeEventBytes {
				w.disableResume()
				w.forward(w.pending)
				w.pending = nil
				w.passThrough = true
			}
			return len(data), nil
		}
		frame := bytes.Clone(w.pending[:end])
		w.pending = w.pending[end:]
		w.forward(w.stream.appendFrame(frame))
	}
}

func (w *responseWriter) disableResume() {
	w.stream.store.mu.Lock()
	w.stream.store.markUnavailableLocked(w.stream)
	w.stream.store.mu.Unlock()
	if !w.ResponseWriter.Written() {
		w.ResponseWriter.Header().Del(resumeIDHeader)
		w.ResponseWriter.Header().Del(resumeURLHeader)
	}
}

func (w *responseWriter) WriteString(value string) (int, error) {
	return w.Write([]byte(value))
}

func (w *responseWriter) Flush() {
	w.flushPending()
	if w.connected() {
		w.ResponseWriter.Flush()
	}
}

func (w *responseWriter) flushPending() {
	if len(w.pending) == 0 {
		return
	}
	if w.passThrough {
		w.forward(w.pending)
		w.pending = nil
		return
	}
	frame := bytes.Clone(w.pending)
	if !bytes.HasSuffix(frame, []byte("\n\n")) && !bytes.HasSuffix(frame, []byte("\r\n\r\n")) {
		frame = append(frame, '\n', '\n')
	}
	w.forward(w.stream.appendFrame(frame))
	w.pending = nil
}

func isSSEPrefix(data []byte) bool {
	for _, prefix := range [][]byte{[]byte("data:"), []byte("event:"), []byte(":")} {
		if bytes.HasPrefix(data, prefix) || len(data) < len(prefix) && bytes.HasPrefix(prefix, data) {
			return true
		}
	}
	return false
}

func (w *responseWriter) forward(data []byte) {
	if !w.connected() {
		return
	}
	if _, err := w.ResponseWriter.Write(data); err != nil {
		w.disconnected = true
	}
}

func (w *responseWriter) connected() bool {
	if w.disconnected {
		return false
	}
	if w.clientCtx.Err() != nil {
		w.disconnected = true
		return false
	}
	return true
}

func sseFrameEnd(data []byte) int {
	for index := 0; index+1 < len(data); index++ {
		if index+4 <= len(data) && bytes.Equal(data[index:index+4], []byte("\r\n\r\n")) {
			return index + 4
		}
		if data[index] != '\n' {
			continue
		}
		if data[index+1] == '\n' {
			return index + 2
		}
	}
	return 0
}
