/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
package controller

import (
	"crypto/hmac"
	"crypto/sha256"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/gin-gonic/gin"
)

const (
	epayUserCallbackTokenParam  = "newapi_callback_token"
	epayUserCallbackExpiryParam = "newapi_callback_exp"
	epayUserCallbackVersion     = "v1"
	epayUserCallbackTTL         = 48 * time.Hour
)

var errInvalidEpayUserCallback = errors.New("invalid epay user callback")

func isPublicCallbackHostname(hostname string) bool {
	labels := strings.Split(strings.TrimSuffix(hostname, "."), ".")
	if len(labels) < 2 {
		return false
	}
	if len(hostname) > 253 {
		return false
	}

	hasTopLevelLetter := false
	for index, label := range labels {
		if label == "" || len(label) > 63 || strings.HasPrefix(label, "-") || strings.HasSuffix(label, "-") {
			return false
		}
		for _, character := range label {
			if !((character >= 'a' && character <= 'z') || (character >= 'A' && character <= 'Z') || (character >= '0' && character <= '9') || character == '-') {
				return false
			}
			if index == len(labels)-1 && ((character >= 'a' && character <= 'z') || (character >= 'A' && character <= 'Z')) {
				hasTopLevelLetter = true
			}
		}
	}
	lastLabel := strings.ToLower(labels[len(labels)-1])
	switch lastLabel {
	case "local", "localhost", "internal", "test", "invalid":
		return false
	}
	return hasTopLevelLetter
}

func secureEpayUserCallbackResponse(c *gin.Context) {
	c.Header("Cache-Control", "no-store, no-cache, must-revalidate, private, max-age=0")
	c.Header("Pragma", "no-cache")
	c.Header("Expires", "0")
	c.Header("Referrer-Policy", "no-referrer")
}

// epayUserCallbackKey is derived from the persisted configuration-encryption
// secret whenever available. This keeps payment return URLs valid across
// process restarts even when SESSION_SECRET/CRYPTO_SECRET are not configured.
func epayUserCallbackKey() ([]byte, error) {
	secret := strings.TrimSpace(common.ConfigEncryptionSecret)
	if secret == "" {
		secret = strings.TrimSpace(common.CryptoSecret)
	}
	if secret == "" {
		return nil, errInvalidEpayUserCallback
	}
	return []byte("new-api-epay-user-callback:" + secret), nil
}

func epayUserCallbackMessage(kind, tradeNo, gatewayID string, expiry int64) string {
	return strings.Join([]string{
		epayUserCallbackVersion,
		kind,
		tradeNo,
		gatewayID,
		strconv.FormatInt(expiry, 10),
	}, "\x00")
}

func signEpayUserCallback(kind, tradeNo, gatewayID string, expiry int64) (string, error) {
	key, err := epayUserCallbackKey()
	if err != nil {
		return "", err
	}
	mac := hmac.New(sha256.New, key)
	_, _ = mac.Write([]byte(epayUserCallbackMessage(kind, tradeNo, gatewayID, expiry)))
	return fmt.Sprintf("%x", mac.Sum(nil)), nil
}

func parsePublicCallbackURL(rawBaseURL string) (*url.URL, error) {
	base, err := url.Parse(strings.TrimRight(strings.TrimSpace(rawBaseURL), "/"))
	if err != nil || base == nil || base.Host == "" ||
		(!strings.EqualFold(base.Scheme, "http") && !strings.EqualFold(base.Scheme, "https")) ||
		base.User != nil || base.Opaque != "" || base.RawQuery != "" || base.ForceQuery || base.Fragment != "" ||
		net.ParseIP(base.Hostname()) != nil ||
		!isPublicCallbackHostname(base.Hostname()) {
		return nil, errInvalidEpayUserCallback
	}
	return base, nil
}

func parseEpayCallbackOrigin(rawBaseURL string) (*url.URL, error) {
	base, err := parsePublicCallbackURL(rawBaseURL)
	if err != nil || (base.Path != "" && base.Path != "/") {
		return nil, errInvalidEpayUserCallback
	}
	return base, nil
}

func buildEpayUserCallbackURL(rawBaseURL, pathName, kind, tradeNo, gatewayID string, now time.Time) (*url.URL, error) {
	base, err := parsePublicCallbackURL(rawBaseURL)
	if err != nil {
		return nil, err
	}
	if tradeNo == "" || kind == "" {
		return nil, errInvalidEpayUserCallback
	}
	base.Path = strings.TrimRight(base.Path, "/") + pathName
	base.RawPath = ""

	expiry := now.Add(epayUserCallbackTTL).Unix()
	token, err := signEpayUserCallback(kind, tradeNo, gatewayID, expiry)
	if err != nil {
		return nil, err
	}
	query := base.Query()
	query.Set(epayUserCallbackExpiryParam, strconv.FormatInt(expiry, 10))
	query.Set(epayUserCallbackTokenParam, token)
	base.RawQuery = query.Encode()
	return base, nil
}

func buildEpayNotifyURL(rawBaseURL string) (*url.URL, error) {
	base, err := parsePublicCallbackURL(rawBaseURL)
	if err != nil {
		return nil, err
	}
	base.Path = strings.TrimRight(base.Path, "/") + "/api/user/epay/notify"
	base.RawPath = ""
	return base, nil
}

func verifyEpayUserCallback(kind, tradeNo, gatewayID, expiryValue, token string, now time.Time) bool {
	if kind == "" || tradeNo == "" || token == "" || len(token) != sha256.Size*2 {
		return false
	}
	expiry, err := strconv.ParseInt(expiryValue, 10, 64)
	if err != nil || expiry < now.Unix() || expiry > now.Add(epayUserCallbackTTL+time.Minute).Unix() {
		return false
	}
	expected, err := signEpayUserCallback(kind, tradeNo, gatewayID, expiry)
	return err == nil && hmac.Equal([]byte(expected), []byte(token))
}

// parseEpayUserCallbackParams keeps the New API callback token in the URL
// query only. Gateway parameters may arrive in either the query or a POST
// form, but callback credentials must never be accepted from a mutable body.
func parseEpayUserCallbackParams(c *gin.Context) (params map[string]string, expiry, token string, ok bool) {
	if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodPost {
		return nil, "", "", false
	}
	query := c.Request.URL.Query()
	expiryValues, tokenValues := query[epayUserCallbackExpiryParam], query[epayUserCallbackTokenParam]
	if len(expiryValues) != 1 || len(tokenValues) != 1 {
		return nil, "", "", false
	}
	params = make(map[string]string)
	for key, values := range query {
		if len(values) != 1 {
			return nil, "", "", false
		}
		params[key] = values[0]
	}
	expiry = params[epayUserCallbackExpiryParam]
	token = params[epayUserCallbackTokenParam]
	delete(params, epayUserCallbackExpiryParam)
	delete(params, epayUserCallbackTokenParam)

	if c.Request.Method == http.MethodPost {
		if err := c.Request.ParseForm(); err != nil {
			return nil, "", "", false
		}
		for key, values := range c.Request.PostForm {
			if key == epayUserCallbackExpiryParam || key == epayUserCallbackTokenParam || len(values) != 1 {
				return nil, "", "", false
			}
			if _, exists := params[key]; exists {
				return nil, "", "", false
			}
			params[key] = values[0]
		}
	}

	return params, expiry, token, len(params) > 0 && expiry != "" && token != ""
}

func epayUserCallbackFailure(c *gin.Context, target string) {
	c.Redirect(http.StatusFound, paymentReturnPath(target+"?pay=fail"))
}

func isEpayUserCallbackEnabled() bool {
	return operation_setting.IsPaymentComplianceConfirmed() && isEpayWebhookConfigured()
}
