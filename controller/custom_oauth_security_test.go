package controller

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/service"
	"github.com/QuantumNous/new-api/setting/system_setting"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestFetchCustomOAuthDiscoveryAppliesFetchProtections(t *testing.T) {
	previousMode := gin.Mode()
	gin.SetMode(gin.TestMode)
	t.Cleanup(func() { gin.SetMode(previousMode) })

	fetchSetting := system_setting.GetFetchSetting()
	previousFetchSetting := *fetchSetting
	t.Cleanup(func() {
		*fetchSetting = previousFetchSetting
		service.InitHttpClient()
	})
	fetchSetting.EnableSSRFProtection = true
	fetchSetting.AllowPrivateIp = false
	fetchSetting.DomainFilterMode = false
	fetchSetting.IpFilterMode = false
	fetchSetting.DomainList = nil
	fetchSetting.IpList = nil
	fetchSetting.AllowedPorts = []string{"1-65535"}
	fetchSetting.ApplyIPFilterForDomain = true
	service.InitHttpClient()

	var requests atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		requests.Add(1)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"issuer":"https://issuer.example"}`))
	}))
	defer server.Close()

	requestBody, err := common.Marshal(FetchCustomOAuthDiscoveryRequest{WellKnownURL: server.URL + "/.well-known/openid-configuration"})
	require.NoError(t, err)
	response := httptest.NewRecorder()
	context, _ := gin.CreateTestContext(response)
	context.Request = httptest.NewRequest(http.MethodPost, "/api/custom-oauth-provider/discovery", bytes.NewReader(requestBody))
	FetchCustomOAuthDiscovery(context)
	assert.Zero(t, requests.Load(), "private destinations must be rejected before connecting")
	assert.NotContains(t, response.Body.String(), `"success":true`)

	fetchSetting.AllowPrivateIp = true
	oversizedServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"issuer":"` + strings.Repeat("x", 1<<20) + `"}`))
	}))
	defer oversizedServer.Close()
	requestBody, err = common.Marshal(FetchCustomOAuthDiscoveryRequest{WellKnownURL: oversizedServer.URL + "/.well-known/openid-configuration"})
	require.NoError(t, err)
	response = httptest.NewRecorder()
	context, _ = gin.CreateTestContext(response)
	context.Request = httptest.NewRequest(http.MethodPost, "/api/custom-oauth-provider/discovery", bytes.NewReader(requestBody))
	FetchCustomOAuthDiscovery(context)
	assert.NotContains(t, response.Body.String(), `"success":true`)
	assert.NotContains(t, response.Body.String(), strings.Repeat("x", 1024), "oversized discovery body must not be returned to the caller")
}
