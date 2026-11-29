package middleware

import (
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/gin-gonic/gin"
)

const (
	captchaVerifyResponseLimit = 64 * 1024
	captchaTokenLimit          = 64 * 1024
)

type captchaVerifyResponse struct {
	Success bool
}

var captchaHTTPClient = &http.Client{
	Timeout: 8 * time.Second,
	CheckRedirect: func(_ *http.Request, _ []*http.Request) error {
		return http.ErrUseLastResponse
	},
}

func CaptchaCheck() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !common.TurnstileCheckEnabled {
			c.Next()
			return
		}

		token := c.GetHeader("X-Captcha-Token")
		if token == "" {
			token = c.Query("captcha")
		}
		if token == "" {
			token = c.Query("turnstile")
		}
		if token == "" {
			rejectCaptchaCheck(c, "CAPTCHA_TOKEN_REQUIRED", "验证码不能为空")
			return
		}
		if len(token) > captchaTokenLimit {
			rejectCaptchaCheck(c, "CAPTCHA_VERIFICATION_FAILED", "验证码校验失败，请刷新重试！")
			return
		}

		var (
			valid bool
			err   error
		)
		switch common.CaptchaProvider {
		case "turnstile":
			valid, err = verifyTurnstileToken(c, token)
		case "cap":
			valid, err = verifyCapToken(c, token)
		default:
			err = fmt.Errorf("unsupported CAPTCHA provider")
		}
		if err != nil {
			common.SysLog("CAPTCHA verification request failed: " + err.Error())
		}
		if err != nil || !valid {
			rejectCaptchaCheck(c, "CAPTCHA_VERIFICATION_FAILED", "验证码校验失败，请刷新重试！")
			return
		}

		c.Next()
	}
}

// TurnstileCheck keeps the existing middleware entry point available to callers.
func TurnstileCheck() gin.HandlerFunc {
	return CaptchaCheck()
}

func verifyTurnstileToken(c *gin.Context, token string) (bool, error) {
	form := url.Values{
		"secret":   {common.TurnstileSecretKey},
		"response": {token},
		"remoteip": {c.ClientIP()},
	}
	return verifyCaptchaResponse(c, "https://challenges.cloudflare.com/turnstile/v0/siteverify", "application/x-www-form-urlencoded", strings.NewReader(form.Encode()))
}

func verifyCapToken(c *gin.Context, token string) (bool, error) {
	endpoint, err := url.JoinPath(common.CapAPIEndpoint, "siteverify")
	if err != nil {
		return false, fmt.Errorf("invalid Cap API endpoint")
	}
	payload, err := common.Marshal(map[string]string{
		"secret":   common.CapSecretKey,
		"response": token,
	})
	if err != nil {
		return false, fmt.Errorf("encode Cap siteverify request: %w", err)
	}
	return verifyCaptchaResponse(c, endpoint, "application/json", strings.NewReader(string(payload)))
}

func verifyCaptchaResponse(c *gin.Context, endpoint string, contentType string, body io.Reader) (bool, error) {
	request, err := http.NewRequestWithContext(c.Request.Context(), http.MethodPost, endpoint, body)
	if err != nil {
		return false, err
	}
	request.Header.Set("Content-Type", contentType)

	response, err := captchaHTTPClient.Do(request)
	if err != nil {
		return false, err
	}
	defer response.Body.Close()

	if response.StatusCode < http.StatusOK || response.StatusCode >= http.StatusMultipleChoices {
		return false, fmt.Errorf("siteverify returned HTTP %d", response.StatusCode)
	}

	var result captchaVerifyResponse
	if err := common.DecodeJson(io.LimitReader(response.Body, captchaVerifyResponseLimit), &result); err != nil {
		return false, err
	}
	return result.Success, nil
}

func rejectCaptchaCheck(c *gin.Context, code string, message string) {
	c.JSON(http.StatusOK, gin.H{
		"success": false,
		"code":    code,
		"message": message,
	})
	c.Abort()
}
