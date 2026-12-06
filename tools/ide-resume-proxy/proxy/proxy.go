package proxy

import (
	"bufio"
	"bytes"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	NewAPIOrigin      = "https://api.starrybest.com"
	resumeHeader      = "X-NewAPI-Resume"
	resumeIDHeader    = "X-NewAPI-Resume-ID"
	resumeURLHeader   = "X-NewAPI-Resume-URL"
	resumePathPrefix  = "/v1/resume/"
	activeLifetime    = 30 * time.Minute
	completedLifetime = 2 * time.Minute
	resumeRetryDelay  = 300 * time.Millisecond
	maxRequestBody    = 20 << 20
	maxSessionBytes   = 16 << 20
	maxSessionsBytes  = 128 << 20
	maxSessions       = 256
	maxErrorBody      = 1 << 20
	maxModelsBody     = 20 << 20
	sseFrameLimit     = 8 << 20
)

var errResumeUnavailable = errors.New("upstream resumable stream is unavailable")
var errResumeCacheFull = errors.New("local resume cache capacity reached")
var errSSEFrameTooLarge = errors.New("upstream SSE frame exceeds local limit")

type Proxy struct {
	upstream *url.URL
	client   *http.Client
	mu       sync.Mutex
	byID     map[string]*session
	byKey    map[string][]*session
	bytes    int
}

type session struct {
	proxy            *Proxy
	id               string
	key              string
	clientCtx        context.Context
	expiresAt        time.Time
	frames           [][]byte
	byteCount        int
	statusCode       int
	contentType      string
	errorBody        []byte
	ready            chan struct{}
	notify           chan struct{}
	complete         bool
	detached         bool
	attachGeneration uint64
	readyOnce        sync.Once
	detachedCh       chan struct{}
	cancel           context.CancelFunc
}

func New() (*Proxy, error) {
	return newWithUpstream(NewAPIOrigin)
}

func newWithUpstream(upstream string) (*Proxy, error) {
	parsed, err := url.Parse(strings.TrimSpace(upstream))
	if err != nil || (parsed.Scheme != "https" && parsed.Scheme != "http") || parsed.Host == "" || parsed.User != nil || parsed.RawQuery != "" || parsed.Fragment != "" || parsed.Path != "" && parsed.Path != "/" {
		return nil, errors.New("upstream must be an http(s) origin such as https://api.example.com")
	}
	if parsed.Scheme == "http" {
		ip := net.ParseIP(parsed.Hostname())
		if (ip == nil || !ip.IsLoopback()) && !strings.EqualFold(parsed.Hostname(), "localhost") {
			return nil, errors.New("plain HTTP upstream is only allowed for loopback development hosts")
		}
	}
	parsed.Path = ""

	return &Proxy{
		upstream: parsed,
		client: &http.Client{
			Transport: &http.Transport{
				Proxy:                 http.ProxyFromEnvironment,
				DialContext:           (&net.Dialer{Timeout: 10 * time.Second, KeepAlive: 30 * time.Second}).DialContext,
				ForceAttemptHTTP2:     true,
				MaxIdleConns:          64,
				MaxIdleConnsPerHost:   16,
				IdleConnTimeout:       90 * time.Second,
				TLSHandshakeTimeout:   10 * time.Second,
				ResponseHeaderTimeout: 0,
			},
			CheckRedirect: func(_ *http.Request, _ []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
		byID:  make(map[string]*session),
		byKey: make(map[string][]*session),
	}, nil
}

func (p *Proxy) Handler() http.Handler {
	return http.HandlerFunc(p.serveHTTP)
}

func (p *Proxy) CleanupLoop(ctx context.Context) {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			p.purgeExpired()
		}
	}
}

func (p *Proxy) serveHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if !allowedPath(r.URL.Path, r.Method) {
		http.NotFound(w, r)
		return
	}
	if r.Method == http.MethodGet {
		p.proxyGet(w, r)
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxRequestBody))
	if err != nil {
		http.Error(w, "request body is invalid or too large", http.StatusRequestEntityTooLarge)
		return
	}
	if !isStreamRequest(body) {
		p.proxyPost(w, r, body)
		return
	}
	if strings.TrimSpace(r.Header.Get("Authorization")) == "" {
		http.Error(w, "Authorization header is required", http.StatusUnauthorized)
		return
	}
	p.proxyStream(w, r, body)
}

func allowedPath(path, method string) bool {
	if method == http.MethodGet {
		return path == "/v1/models" || strings.HasPrefix(path, "/v1/models/") || validResumePath(path)
	}
	return method == http.MethodPost && (path == "/v1/chat/completions" || path == "/v1/completions")
}

func isStreamRequest(body []byte) bool {
	var request struct {
		Stream bool `json:"stream"`
	}
	return json.Unmarshal(body, &request) == nil && request.Stream
}

func (p *Proxy) proxyGet(w http.ResponseWriter, r *http.Request) {
	request, err := p.newUpstreamRequest(r.Context(), r, nil, r.URL.Path, r.URL.RawQuery)
	if err != nil {
		http.Error(w, "could not create upstream request", http.StatusBadGateway)
		return
	}
	response, err := p.client.Do(request)
	if err != nil {
		http.Error(w, "upstream request failed", http.StatusBadGateway)
		return
	}
	defer response.Body.Close()
	copyResponseHeaders(w.Header(), response.Header)
	w.WriteHeader(response.StatusCode)
	_, _ = io.Copy(w, io.LimitReader(response.Body, maxModelsBody))
}

func (p *Proxy) proxyPost(w http.ResponseWriter, r *http.Request, body []byte) {
	request, err := p.newUpstreamRequest(r.Context(), r, body, r.URL.Path, r.URL.RawQuery)
	if err != nil {
		http.Error(w, "could not create upstream request", http.StatusBadGateway)
		return
	}
	response, err := p.client.Do(request)
	if err != nil {
		http.Error(w, "upstream request failed", http.StatusBadGateway)
		return
	}
	defer response.Body.Close()
	copyResponseHeaders(w.Header(), response.Header)
	w.WriteHeader(response.StatusCode)
	_, _ = io.Copy(w, response.Body)
}

func (p *Proxy) proxyStream(w http.ResponseWriter, r *http.Request, body []byte) {
	key := requestKey(r, body)
	p.purgeExpired()
	p.mu.Lock()
	var current *session
	var generation uint64
	for i := len(p.byKey[key]) - 1; i >= 0; i-- {
		candidate := p.byKey[key][i]
		if time.Now().Before(candidate.expiresAt) && (candidate.detached || !candidate.complete && candidate.clientCtx.Err() != nil) {
			current = candidate
			current.detached = false
			current.clientCtx = r.Context()
			current.attachGeneration++
			current.detachedCh = make(chan struct{})
			generation = current.attachGeneration
			break
		}
	}
	if current != nil {
		p.mu.Unlock()
		p.serveSession(w, r, current, generation)
		return
	}
	if len(p.byID) >= maxSessions {
		p.mu.Unlock()
		http.Error(w, "resume session capacity reached", http.StatusServiceUnavailable)
		return
	}
	id, err := newUUIDv4()
	if err != nil {
		p.mu.Unlock()
		http.Error(w, "could not create resume request ID", http.StatusInternalServerError)
		return
	}
	ctx, cancel := context.WithTimeout(context.Background(), activeLifetime)
	current = &session{
		proxy:            p,
		id:               id,
		key:              key,
		clientCtx:        r.Context(),
		attachGeneration: 1,
		expiresAt:        time.Now().Add(activeLifetime),
		statusCode:       http.StatusOK,
		contentType:      "text/event-stream",
		ready:            make(chan struct{}),
		notify:           make(chan struct{}),
		detachedCh:       make(chan struct{}),
		cancel:           cancel,
	}
	generation = current.attachGeneration
	p.byID[id] = current
	p.byKey[key] = append(p.byKey[key], current)
	p.mu.Unlock()

	go p.consume(ctx, current, r, body)
	p.serveSession(w, r, current, generation)
}

func (p *Proxy) consume(ctx context.Context, s *session, original *http.Request, body []byte) {
	defer s.cancel()

	request, err := p.newUpstreamRequest(ctx, original, body, original.URL.Path, original.URL.RawQuery)
	if err != nil {
		s.fail(http.StatusBadGateway, []byte(`{"error":{"message":"could not create upstream request"}}`))
		return
	}
	request.Header.Set(resumeHeader, "true")
	request.Header.Set(resumeIDHeader, s.id)
	response, err := p.client.Do(request)
	if err != nil {
		s.beginStream()
		p.resume(ctx, s, original, s.id, 0)
		return
	}
	if response.StatusCode != http.StatusOK || !strings.HasPrefix(response.Header.Get("Content-Type"), "text/event-stream") {
		body, readErr := io.ReadAll(io.LimitReader(response.Body, maxErrorBody))
		response.Body.Close()
		if readErr != nil {
			s.fail(http.StatusBadGateway, []byte(`{"error":{"message":"upstream error response could not be read"}}`))
			return
		}
		s.fail(response.StatusCode, body)
		return
	}

	s.muSetHeaders(response)
	resumeID := response.Header.Get(resumeIDHeader)
	if resumeID == "" {
		resumeID = s.id
	}
	lastEventID, done, readErr := readEvents(response.Body, s.appendFrame)
	response.Body.Close()
	if errors.Is(readErr, errResumeCacheFull) || errors.Is(readErr, errSSEFrameTooLarge) {
		s.finish(readErr)
		return
	}
	if done {
		s.finish(readErr)
		return
	}
	p.resume(ctx, s, original, resumeID, lastEventID)
}

func (p *Proxy) resume(ctx context.Context, s *session, original *http.Request, resumeID string, lastEventID uint64) {
	missingResumeCount := 0
	for time.Now().Before(s.expiresAt) {
		if ctx.Err() != nil {
			s.finish(ctx.Err())
			return
		}
		resumeRequest, requestErr := p.newUpstreamRequest(ctx, original, nil, resumePathPrefix+resumeID, "")
		if requestErr != nil {
			s.finish(requestErr)
			return
		}
		resumeRequest.Method = http.MethodGet
		resumeRequest.Header.Set("Last-Event-ID", strconv.FormatUint(lastEventID, 10))
		resumeResponse, requestErr := p.client.Do(resumeRequest)
		if requestErr != nil {
			if !sleepContext(ctx, resumeRetryDelay) {
				s.finish(ctx.Err())
				return
			}
			continue
		}
		if resumeResponse.StatusCode == http.StatusNotFound {
			resumeResponse.Body.Close()
			missingResumeCount++
			if missingResumeCount >= 3 {
				s.finish(errResumeUnavailable)
				return
			}
			if !sleepContext(ctx, resumeRetryDelay) {
				s.finish(ctx.Err())
				return
			}
			continue
		}
		if resumeResponse.StatusCode != http.StatusOK || !strings.HasPrefix(resumeResponse.Header.Get("Content-Type"), "text/event-stream") {
			resumeResponse.Body.Close()
			s.finish(errResumeUnavailable)
			return
		}
		missingResumeCount = 0
		nextEventID, done, readErr := readEvents(resumeResponse.Body, s.appendFrame)
		resumeResponse.Body.Close()
		lastEventID = nextEventID
		if errors.Is(readErr, errResumeCacheFull) || errors.Is(readErr, errSSEFrameTooLarge) {
			s.finish(readErr)
			return
		}
		if done || readErr == nil || ctx.Err() != nil {
			s.finish(readErr)
			return
		}
	}
	s.finish(errResumeUnavailable)
}

func (p *Proxy) newUpstreamRequest(ctx context.Context, original *http.Request, body []byte, path, query string) (*http.Request, error) {
	target := *p.upstream
	target.Path = path
	target.RawPath = ""
	target.RawQuery = query
	request, err := http.NewRequestWithContext(ctx, original.Method, target.String(), bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	for _, header := range []string{"Authorization", "Content-Type", "Accept", "OpenAI-Organization", "OpenAI-Project", "OpenAI-Beta", "Last-Event-ID"} {
		for _, value := range original.Header.Values(header) {
			request.Header.Add(header, value)
		}
	}
	return request, nil
}

func requestKey(request *http.Request, body []byte) string {
	hash := sha256.New()
	_, _ = io.WriteString(hash, request.Method+"\x00"+request.URL.Path+"\x00"+request.URL.RawQuery+"\x00"+request.Header.Get("Authorization")+"\x00")
	for _, header := range []string{"Content-Type", "Accept", "OpenAI-Organization", "OpenAI-Project", "OpenAI-Beta"} {
		for _, value := range request.Header.Values(header) {
			_, _ = io.WriteString(hash, header+"\x00"+value+"\x00")
		}
	}
	canonicalBody := body
	var value any
	decoder := json.NewDecoder(bytes.NewReader(body))
	decoder.UseNumber()
	if decoder.Decode(&value) == nil {
		if encoded, err := json.Marshal(value); err == nil {
			canonicalBody = encoded
		}
	}
	_, _ = hash.Write(canonicalBody)
	return hex.EncodeToString(hash.Sum(nil))
}

func (s *session) muSetHeaders(response *http.Response) {
	s.proxy.mu.Lock()
	s.statusCode = response.StatusCode
	if contentType := response.Header.Get("Content-Type"); contentType != "" {
		s.contentType = contentType
	}
	s.readyOnce.Do(func() { close(s.ready) })
	s.signalLocked()
	s.proxy.mu.Unlock()
}

func (s *session) beginStream() {
	s.proxy.mu.Lock()
	s.statusCode = http.StatusOK
	s.contentType = "text/event-stream"
	s.readyOnce.Do(func() { close(s.ready) })
	s.signalLocked()
	s.proxy.mu.Unlock()
}

func (s *session) fail(status int, body []byte) {
	s.proxy.mu.Lock()
	s.statusCode = status
	s.contentType = "application/json"
	s.errorBody = bytes.Clone(body)
	s.complete = true
	s.expiresAt = time.Now().Add(completedLifetime)
	s.readyOnce.Do(func() { close(s.ready) })
	s.signalLocked()
	s.proxy.mu.Unlock()
}

func (s *session) finish(err error) {
	s.proxy.mu.Lock()
	if err != nil && !errors.Is(err, io.EOF) && !errors.Is(err, context.Canceled) {
		if !s.complete {
			s.errorBody = []byte("data: {\"error\":{\"message\":\"stream resume failed\"}}\n\n")
		}
	}
	s.complete = true
	s.expiresAt = time.Now().Add(completedLifetime)
	s.readyOnce.Do(func() { close(s.ready) })
	s.signalLocked()
	s.proxy.mu.Unlock()
}

func (s *session) appendFrame(frame []byte) (bool, bool) {
	s.proxy.mu.Lock()
	defer s.proxy.mu.Unlock()
	if s.complete || s.byteCount+len(frame) > maxSessionBytes || s.proxy.bytes+len(frame) > maxSessionsBytes {
		return false, false
	}
	copyOfFrame := bytes.Clone(frame)
	s.frames = append(s.frames, copyOfFrame)
	s.byteCount += len(copyOfFrame)
	s.proxy.bytes += len(copyOfFrame)
	s.signalLocked()
	return bytes.Contains(copyOfFrame, []byte("data: [DONE]")), true
}

func (s *session) snapshot(cursor int) ([][]byte, bool, bool, int, string, []byte, <-chan struct{}) {
	s.proxy.mu.Lock()
	defer s.proxy.mu.Unlock()
	if cursor < 0 {
		cursor = 0
	}
	if cursor > len(s.frames) {
		cursor = len(s.frames)
	}
	frames := make([][]byte, 0, len(s.frames)-cursor)
	for _, frame := range s.frames[cursor:] {
		frames = append(frames, bytes.Clone(frame))
	}
	return frames, s.complete, len(s.errorBody) > 0, s.statusCode, s.contentType, bytes.Clone(s.errorBody), s.notify
}

func (s *session) cursorAfterEventID(eventID uint64) int {
	s.proxy.mu.Lock()
	defer s.proxy.mu.Unlock()
	for index, frame := range s.frames {
		if parseEventID(frame) > eventID {
			return index
		}
	}
	return len(s.frames)
}

func (s *session) signalLocked() {
	close(s.notify)
	s.notify = make(chan struct{})
}

func (p *Proxy) serveSession(w http.ResponseWriter, r *http.Request, s *session, generation uint64) {
	select {
	case <-r.Context().Done():
		p.detach(s, generation)
		return
	case <-s.ready:
	}

	p.mu.Lock()
	w.Header().Set("X-NewAPI-Resume-ID", s.id)
	w.Header().Set("X-NewAPI-Resume-URL", resumePathPrefix+s.id)
	w.Header().Set("Cache-Control", "no-cache, no-store")
	status, contentType, errorBody := s.statusCode, s.contentType, bytes.Clone(s.errorBody)
	p.mu.Unlock()
	w.Header().Set("Content-Type", contentType)
	flusher, canFlush := w.(http.Flusher)
	w.WriteHeader(status)
	if len(errorBody) > 0 {
		_, _ = w.Write(errorBody)
		return
	}
	if !canFlush {
		return
	}

	cursor := 0
	if value := r.Header.Get("Last-Event-ID"); value != "" {
		if parsed, err := strconv.ParseUint(value, 10, 64); err == nil && parsed > 0 {
			cursor = s.cursorAfterEventID(parsed)
		}
	}
	for {
		frames, complete, failed, _, _, errorBody, notify := s.snapshot(cursor)
		for _, frame := range frames {
			if _, err := w.Write(frame); err != nil {
				p.detach(s, generation)
				return
			}
			flusher.Flush()
			cursor++
		}
		if failed && len(errorBody) > 0 {
			_, _ = w.Write(errorBody)
			flusher.Flush()
			return
		}
		if complete {
			if r.Context().Err() != nil {
				p.detach(s, generation)
			}
			return
		}
		select {
		case <-r.Context().Done():
			p.detach(s, generation)
			return
		case <-notify:
		}
	}
}

func (p *Proxy) detach(s *session, generation uint64) {
	p.mu.Lock()
	if s.attachGeneration == generation {
		s.detached = true
		close(s.detachedCh)
	}
	p.mu.Unlock()
}

func (p *Proxy) purgeExpired() {
	p.mu.Lock()
	defer p.mu.Unlock()
	now := time.Now()
	for _, s := range p.byID {
		if now.After(s.expiresAt) {
			p.removeLocked(s)
		}
	}
}

func (p *Proxy) removeLocked(s *session) {
	delete(p.byID, s.id)
	sessions := p.byKey[s.key]
	for index, candidate := range sessions {
		if candidate == s {
			p.byKey[s.key] = append(sessions[:index], sessions[index+1:]...)
			break
		}
	}
	if len(p.byKey[s.key]) == 0 {
		delete(p.byKey, s.key)
	}
	p.bytes -= s.byteCount
	if p.bytes < 0 {
		p.bytes = 0
	}
	if s.cancel != nil {
		s.cancel()
	}
}

func readEvents(reader io.Reader, appendFrame func([]byte) (bool, bool)) (uint64, bool, error) {
	buffered := bufio.NewReader(reader)
	frame := make([]byte, 0, 4096)
	var lastID uint64
	doneSeen := false
	for {
		line, err := buffered.ReadBytes('\n')
		frame = append(frame, line...)
		if len(frame) > sseFrameLimit {
			return lastID, false, errSSEFrameTooLarge
		}
		if len(bytes.TrimSpace(line)) == 0 && len(frame) > 0 {
			id := parseEventID(frame)
			if id > lastID {
				lastID = id
			}
			done, stored := appendFrame(frame)
			if !stored {
				return lastID, false, errResumeCacheFull
			}
			frame = frame[:0]
			if done {
				doneSeen = true
			}
		}
		if err != nil {
			if err == io.EOF && len(frame) == 0 {
				return lastID, doneSeen, nil
			}
			return lastID, false, err
		}
	}
}

func validResumePath(path string) bool {
	if !strings.HasPrefix(path, resumePathPrefix) {
		return false
	}
	identifier := strings.TrimPrefix(path, resumePathPrefix)
	return len(identifier) == 36 && strings.Count(identifier, "-") == 4
}

func parseEventID(frame []byte) uint64 {
	for _, line := range bytes.Split(frame, []byte{'\n'}) {
		if value, ok := bytes.CutPrefix(bytes.TrimSuffix(line, []byte{'\r'}), []byte("id: ")); ok {
			parsed, _ := strconv.ParseUint(string(value), 10, 64)
			return parsed
		}
	}
	return 0
}

func newUUIDv4() (string, error) {
	var id [16]byte
	if _, err := rand.Read(id[:]); err != nil {
		return "", err
	}
	id[6] = id[6]&0x0f | 0x40
	id[8] = id[8]&0x3f | 0x80
	return fmt.Sprintf("%08x-%04x-%04x-%04x-%012x", id[0:4], id[4:6], id[6:8], id[8:10], id[10:16]), nil
}

func copyResponseHeaders(target, source http.Header) {
	for _, header := range []string{"Content-Type", "Cache-Control", "Retry-After", resumeIDHeader, resumeURLHeader} {
		if value := source.Get(header); value != "" {
			target.Set(header, value)
		}
	}
}

func sleepContext(ctx context.Context, duration time.Duration) bool {
	timer := time.NewTimer(duration)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return false
	case <-timer.C:
		return true
	}
}
