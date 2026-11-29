package middleware

import (
	"io"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCapCaptchaCheckVerifiesTokenWithConfiguredSite(t *testing.T) {
	gin.SetMode(gin.TestMode)

	for _, test := range []struct {
		name        string
		token       string
		verifyBody  string
		wantSuccess bool
		wantCode    string
	}{
		{
			name:        "valid token reaches the protected handler",
			token:       "cap-token",
			verifyBody:  `{"success":true}`,
			wantSuccess: true,
		},
		{
			name:       "rejected token is blocked",
			token:      "expired-token",
			verifyBody: `{"success":false}`,
			wantCode:   "CAPTCHA_VERIFICATION_FAILED",
		},
		{
			name:       "missing token is blocked without a siteverify request",
			wantCode:   "CAPTCHA_TOKEN_REQUIRED",
			verifyBody: `{"success":true}`,
		},
	} {
		t.Run(test.name, func(t *testing.T) {
			verifyCalls := 0
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				verifyCalls++
				assert.Equal(t, "/site-key/siteverify", r.URL.Path)
				assert.Equal(t, http.MethodPost, r.Method)
				assert.Equal(t, "application/json", r.Header.Get("Content-Type"))

				var payload map[string]string
				body, err := io.ReadAll(r.Body)
				if assert.NoError(t, err) {
					assert.NoError(t, common.Unmarshal(body, &payload))
				}
				assert.Equal(t, "cap-secret", payload["secret"])
				assert.Equal(t, test.token, payload["response"])
				w.Header().Set("Content-Type", "application/json")
				_, _ = w.Write([]byte(test.verifyBody))
			}))
			defer server.Close()

			previousEnabled := common.TurnstileCheckEnabled
			previousProvider := common.CaptchaProvider
			previousEndpoint := common.CapAPIEndpoint
			previousSecret := common.CapSecretKey
			common.TurnstileCheckEnabled = true
			common.CaptchaProvider = "cap"
			common.CapAPIEndpoint = server.URL + "/site-key/"
			common.CapSecretKey = "cap-secret"
			t.Cleanup(func() {
				common.TurnstileCheckEnabled = previousEnabled
				common.CaptchaProvider = previousProvider
				common.CapAPIEndpoint = previousEndpoint
				common.CapSecretKey = previousSecret
			})

			handlerReached := false
			router := gin.New()
			router.POST("/protected", CaptchaCheck(), func(c *gin.Context) {
				handlerReached = true
				c.JSON(http.StatusOK, gin.H{"success": true})
			})

			request := httptest.NewRequest(http.MethodPost, "/protected", nil)
			if test.token != "" {
				request.Header.Set("X-Captcha-Token", test.token)
			}
			recorder := httptest.NewRecorder()
			router.ServeHTTP(recorder, request)

			assert.Equal(t, test.wantSuccess, handlerReached)
			if test.wantSuccess {
				assert.Equal(t, 1, verifyCalls)
				assert.Contains(t, recorder.Body.String(), `"success":true`)
				return
			}

			var response struct {
				Code string `json:"code"`
			}
			require.NoError(t, common.Unmarshal(recorder.Body.Bytes(), &response))
			assert.Equal(t, test.wantCode, response.Code)
			if test.token == "" {
				assert.Zero(t, verifyCalls)
			} else {
				assert.Equal(t, 1, verifyCalls)
			}
		})
	}
}

func TestCaptchaHeaderIsAllowedByCORSPreflight(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.Use(CORS())
	router.POST("/api/user/login", func(c *gin.Context) { c.Status(http.StatusNoContent) })

	request := httptest.NewRequest(http.MethodOptions, "/api/user/login", nil)
	request.Header.Set("Origin", "https://client.example.com")
	request.Header.Set("Access-Control-Request-Method", http.MethodPost)
	request.Header.Set("Access-Control-Request-Headers", "x-captcha-token")
	recorder := httptest.NewRecorder()
	router.ServeHTTP(recorder, request)

	assert.Equal(t, http.StatusNoContent, recorder.Code)
	assert.Contains(t, recorder.Header().Get("Access-Control-Allow-Headers"), "X-Captcha-Token")
}
