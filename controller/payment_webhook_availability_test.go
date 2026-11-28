package controller

import (
	"math"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/Calcium-Ion/go-epay/epay"
	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/setting"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

func TestEpayCallbackRequiresOrderedAmountAndMerchant(t *testing.T) {
	client, err := epay.NewClient(&epay.Config{PartnerID: "merchant", Key: "secret"}, "https://pay.example.com")
	require.NoError(t, err)
	for _, tc := range []struct {
		amount, merchant string
		valid            bool
	}{
		{"12.30", "merchant", true}, {"12.3", "merchant", true}, {"12.300", "merchant", true},
		{"0.01", "merchant", false}, {"12.301", "merchant", false}, {"", "merchant", false},
		{"12.30", "other", false}, {"12.30", "", false}, {"1.23e1", "merchant", false},
		{"-12.30", "merchant", false}, {"NaN", "merchant", false}, {"12.30 ", "merchant", false},
	} {
		t.Run(tc.amount+"/"+tc.merchant, func(t *testing.T) {
			assert.Equal(t, tc.valid, epayCallbackMatchesOrder(client, map[string]string{"money": tc.amount, "pid": tc.merchant}, 12.30))
		})
	}
	assert.False(t, epayCallbackMatchesOrder(client, map[string]string{"money": "12.30", "pid": "merchant"}, math.NaN()))
}

func TestEpayUserCallbackTokenBindsOrderGatewayAndExpiry(t *testing.T) {
	previousConfigSecret, previousCryptoSecret := common.ConfigEncryptionSecret, common.CryptoSecret
	common.ConfigEncryptionSecret = "epay-user-return-test-secret"
	common.CryptoSecret = "fallback-secret"
	t.Cleanup(func() {
		common.ConfigEncryptionSecret = previousConfigSecret
		common.CryptoSecret = previousCryptoSecret
	})

	now := time.Unix(1_800_000_000, 0)
	callback, err := buildEpayUserCallbackURL(
		"https://api.example.com",
		"/api/user/epay/return",
		"topup",
		"USR1NO123",
		"primary",
		now,
	)
	require.NoError(t, err)
	query := callback.Query()
	require.NotEmpty(t, query.Get(epayUserCallbackTokenParam))
	assert.True(t, verifyEpayUserCallback("topup", "USR1NO123", "primary", query.Get(epayUserCallbackExpiryParam), query.Get(epayUserCallbackTokenParam), now))
	assert.False(t, verifyEpayUserCallback("topup", "USR1NO124", "primary", query.Get(epayUserCallbackExpiryParam), query.Get(epayUserCallbackTokenParam), now))
	assert.False(t, verifyEpayUserCallback("topup", "USR1NO123", "backup", query.Get(epayUserCallbackExpiryParam), query.Get(epayUserCallbackTokenParam), now))
	assert.False(t, verifyEpayUserCallback("subscription", "USR1NO123", "primary", query.Get(epayUserCallbackExpiryParam), query.Get(epayUserCallbackTokenParam), now))
	assert.False(t, verifyEpayUserCallback("topup", "USR1NO123", "primary", query.Get(epayUserCallbackExpiryParam), query.Get(epayUserCallbackTokenParam), now.Add(epayUserCallbackTTL+time.Second)))

	callbackWithPrefix, err := buildEpayUserCallbackURL("https://api.example.com/newapi/", "/api/user/epay/return", "topup", "USR1NO123", "primary", now)
	require.NoError(t, err)
	assert.Equal(t, "/newapi/api/user/epay/return", callbackWithPrefix.Path)

	for _, baseURL := range []string{
		"javascript://api.example.com",
		"ftp://api.example.com",
		"https://203.0.113.20",
		"https://[2001:db8::1]",
		"https://gateway.internal",
		"https://gateway.test",
		"https://user:password@api.example.com",
		"https://api.example.com/?return=elsewhere",
		"https://api.example.com/#fragment",
	} {
		_, err := buildEpayUserCallbackURL(baseURL, "/api/user/epay/return", "topup", "USR1NO123", "primary", now)
		assert.Error(t, err, baseURL)
	}
}

func TestEpayNotifyURLRequiresPublicHostname(t *testing.T) {
	notifyURL, err := buildEpayNotifyURL("https://pay.example.com/")
	require.NoError(t, err)
	assert.Equal(t, "https://pay.example.com/api/user/epay/notify", notifyURL.String())

	notifyURL, err = buildEpayNotifyURL("https://pay.example.com/newapi/")
	require.NoError(t, err)
	assert.Equal(t, "https://pay.example.com/newapi/api/user/epay/notify", notifyURL.String())

	for _, callbackAddress := range []string{
		"http://203.0.113.20:3000",
		"https://[2001:db8::1]",
		"http://localhost:3000",
	} {
		_, err := buildEpayNotifyURL(callbackAddress)
		assert.Error(t, err, callbackAddress)
	}
}

func TestParseEpayUserCallbackParamsKeepsCapabilityInQuery(t *testing.T) {
	previousConfigSecret, previousCryptoSecret := common.ConfigEncryptionSecret, common.CryptoSecret
	common.ConfigEncryptionSecret = "epay-user-return-parse-secret"
	common.CryptoSecret = "fallback-secret"
	t.Cleanup(func() {
		common.ConfigEncryptionSecret = previousConfigSecret
		common.CryptoSecret = previousCryptoSecret
	})

	now := time.Now()
	callback, err := buildEpayUserCallbackURL("https://api.example.com", "/api/user/epay/return", "topup", "USR1NO123", "primary", now)
	require.NoError(t, err)
	form := url.Values{
		"out_trade_no":   {"USR1NO123"},
		"type":           {"alipay"},
		"trade_status":   {epay.StatusTradeSuccess},
		"callback_token": {"attacker-controlled-token"},
	}
	recorder := httptest.NewRecorder()
	context, _ := gin.CreateTestContext(recorder)
	context.Request = httptest.NewRequest(http.MethodPost, callback.String(), strings.NewReader(form.Encode()))
	context.Request.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	params, expiry, token, ok := parseEpayUserCallbackParams(context)
	require.True(t, ok)
	assert.Equal(t, "USR1NO123", params["out_trade_no"])
	assert.Equal(t, "alipay", params["type"])
	assert.NotContains(t, params, epayUserCallbackTokenParam)
	assert.Equal(t, callback.Query().Get(epayUserCallbackExpiryParam), expiry)
	assert.Equal(t, callback.Query().Get(epayUserCallbackTokenParam), token)

	callback.RawQuery += "&" + epayUserCallbackTokenParam + "=duplicate"
	recorder = httptest.NewRecorder()
	context, _ = gin.CreateTestContext(recorder)
	context.Request = httptest.NewRequest(http.MethodGet, callback.String(), nil)
	_, _, _, ok = parseEpayUserCallbackParams(context)
	assert.False(t, ok)

	for _, rawQuery := range []string{
		callback.Query().Encode() + "&sign=first&sign=second",
		callback.Query().Encode() + "&out_trade_no=first&out_trade_no=second",
	} {
		recorder = httptest.NewRecorder()
		context, _ = gin.CreateTestContext(recorder)
		context.Request = httptest.NewRequest(http.MethodGet, callback.Path+"?"+rawQuery, nil)
		_, _, _, ok = parseEpayUserCallbackParams(context)
		assert.False(t, ok)
	}

	duplicateBody := url.Values{
		"out_trade_no": {"USR1NO123", "attacker-order"},
	}
	recorder = httptest.NewRecorder()
	context, _ = gin.CreateTestContext(recorder)
	context.Request = httptest.NewRequest(http.MethodPost, callback.String(), strings.NewReader(duplicateBody.Encode()))
	context.Request.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	_, _, _, ok = parseEpayUserCallbackParams(context)
	assert.False(t, ok)
}

func TestEpayUserReturnCompletesTopUpOnceAndRedirects(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	oldDB, oldLogDB := model.DB, model.LOG_DB
	oldConfigSecret, oldQuotaPerUnit := common.ConfigEncryptionSecret, common.QuotaPerUnit
	oldRedisEnabled := common.RedisEnabled
	oldGateways := operation_setting.GetEpayGateways()
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	require.NoError(t, err)
	sqlDB, err := db.DB()
	require.NoError(t, err)
	sqlDB.SetMaxOpenConns(1)
	model.DB, model.LOG_DB = db, db
	common.ConfigEncryptionSecret = "epay-user-return-settlement-secret"
	common.QuotaPerUnit = 1000
	common.RedisEnabled = false
	t.Cleanup(func() {
		model.DB, model.LOG_DB = oldDB, oldLogDB
		common.ConfigEncryptionSecret, common.QuotaPerUnit = oldConfigSecret, oldQuotaPerUnit
		common.RedisEnabled = oldRedisEnabled
		operation_setting.SetEpayGateways(oldGateways)
		require.NoError(t, sqlDB.Close())
	})

	require.NoError(t, db.AutoMigrate(&model.TopUp{}, &model.User{}, &model.Log{}))
	operation_setting.SetEpayGateways([]operation_setting.EpayGateway{{ID: "primary", Name: "Gateway", Address: "https://pay.example.com", MerchantID: "merchant", Key: "secret", Enabled: true}})
	user := model.User{Id: 74001, Username: "epay-return-user", Group: "default", Status: common.UserStatusEnabled}
	require.NoError(t, db.Create(&user).Error)
	topUp := model.TopUp{UserId: user.Id, Amount: 2, Money: 12.30, TradeNo: "USR74001NOEPAYRETURN", PaymentMethod: "alipay", PaymentProvider: model.PaymentProviderEpay, PaymentGateway: "primary", Status: common.TopUpStatusPending}
	require.NoError(t, db.Create(&topUp).Error)

	callback, err := buildEpayUserCallbackURL("https://api.example.com", "/api/user/epay/return", "topup", topUp.TradeNo, topUp.PaymentGateway, time.Now())
	require.NoError(t, err)
	query := callback.Query()
	for key, value := range epay.GenerateParams(map[string]string{
		"out_trade_no": topUp.TradeNo,
		"pid":          "merchant",
		"type":         "alipay",
		"money":        "12.30",
		"trade_no":     "EPAY-RETURN-ORDER",
		"trade_status": epay.StatusTradeSuccess,
	}, "secret") {
		query.Set(key, value)
	}
	callback.RawQuery = query.Encode()

	for range 2 {
		recorder := httptest.NewRecorder()
		context, _ := gin.CreateTestContext(recorder)
		context.Request = httptest.NewRequest(http.MethodGet, callback.String(), nil)
		EpayReturn(context)
		assert.Equal(t, http.StatusFound, recorder.Code)
		assert.Equal(t, "no-referrer", recorder.Header().Get("Referrer-Policy"))
		assert.Contains(t, recorder.Header().Get("Location"), "pay=success")
	}

	var settled model.User
	require.NoError(t, db.Select("quota").Where("id = ?", user.Id).First(&settled).Error)
	assert.Equal(t, 2000, settled.Quota)
	var completed model.TopUp
	require.NoError(t, db.Where("trade_no = ?", topUp.TradeNo).First(&completed).Error)
	assert.Equal(t, common.TopUpStatusSuccess, completed.Status)
	var topUpLogCount int64
	require.NoError(t, db.Model(&model.Log{}).Where("user_id = ? AND type = ?", user.Id, model.LogTypeTopup).Count(&topUpLogCount).Error)
	assert.EqualValues(t, 1, topUpLogCount)
}

func TestEpaySignedUnderpaymentCannotCompleteTopupOrSubscription(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	oldDB, oldLogDB := model.DB, model.LOG_DB
	oldConfigSecret := common.ConfigEncryptionSecret
	oldGateways := operation_setting.GetEpayGateways()
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	require.NoError(t, err)
	sqlDB, err := db.DB()
	require.NoError(t, err)
	sqlDB.SetMaxOpenConns(1)
	model.DB, model.LOG_DB = db, db
	t.Cleanup(func() {
		model.DB, model.LOG_DB = oldDB, oldLogDB
		common.ConfigEncryptionSecret = oldConfigSecret
		operation_setting.SetEpayGateways(oldGateways)
		require.NoError(t, sqlDB.Close())
	})
	common.ConfigEncryptionSecret = "signed-epay-browser-return-test-secret"
	require.NoError(t, db.AutoMigrate(&model.TopUp{}, &model.SubscriptionOrder{}))
	operation_setting.SetEpayGateways([]operation_setting.EpayGateway{{ID: "primary", Name: "Gateway", Address: "https://pay.example.com", MerchantID: "merchant", Key: "secret", Enabled: true}})
	topup := model.TopUp{TradeNo: "topup-order", Money: 12.30, Amount: 100, PaymentGateway: "primary", PaymentMethod: "alipay", PaymentProvider: model.PaymentProviderEpay, Status: common.TopUpStatusPending}
	order := model.SubscriptionOrder{TradeNo: "subscription-order", Money: 12.30, PaymentGateway: "primary", PaymentMethod: "alipay", PaymentProvider: model.PaymentProviderEpay, Status: common.TopUpStatusPending}
	require.NoError(t, db.Create(&topup).Error)
	require.NoError(t, db.Create(&order).Error)
	for _, tc := range []struct {
		name, tradeNo, kind, gatewayID string
		handler                        gin.HandlerFunc
		browser                        bool
	}{
		{"topup notify", topup.TradeNo, "", "", EpayNotify, false},
		{"topup return", topup.TradeNo, "topup", topup.PaymentGateway, EpayReturn, true},
		{"subscription notify", order.TradeNo, "", "", SubscriptionEpayNotify, false},
		{"subscription return", order.TradeNo, "subscription", order.PaymentGateway, SubscriptionEpayReturn, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			for _, signed := range []map[string]string{{"money": "0.01", "pid": "merchant"}, {"money": "12.30", "pid": "other"}} {
				signed["out_trade_no"], signed["type"], signed["trade_status"] = tc.tradeNo, "alipay", epay.StatusTradeSuccess
				params := epay.GenerateParams(signed, "secret")
				query := url.Values{}
				if tc.browser {
					callbackURL, err := buildEpayUserCallbackURL("https://api.example.com", "/callback", tc.kind, tc.tradeNo, tc.gatewayID, time.Now())
					require.NoError(t, err)
					for key, values := range callbackURL.Query() {
						query[key] = values
					}
				}
				for key, value := range params {
					query.Set(key, value)
				}
				recorder := httptest.NewRecorder()
				c, _ := gin.CreateTestContext(recorder)
				c.Request = httptest.NewRequest(http.MethodGet, "/callback?"+query.Encode(), nil)
				tc.handler(c)
				if tc.browser {
					assert.Contains(t, recorder.Header().Get("Location"), "pay=fail")
					assert.Equal(t, "no-referrer", recorder.Header().Get("Referrer-Policy"))
					assert.Contains(t, recorder.Header().Get("Cache-Control"), "no-store")
				} else {
					assert.Equal(t, "fail", recorder.Body.String())
				}
			}
		})
	}
	require.NoError(t, db.First(&topup, topup.Id).Error)
	require.NoError(t, db.First(&order, order.Id).Error)
	assert.Equal(t, common.TopUpStatusPending, topup.Status)
	assert.Equal(t, common.TopUpStatusPending, order.Status)
}

func confirmPaymentComplianceForTest(t *testing.T) {
	t.Helper()
	paymentSetting := operation_setting.GetPaymentSetting()
	originalConfirmed := paymentSetting.ComplianceConfirmed
	originalTermsVersion := paymentSetting.ComplianceTermsVersion
	t.Cleanup(func() {
		paymentSetting.ComplianceConfirmed = originalConfirmed
		paymentSetting.ComplianceTermsVersion = originalTermsVersion
	})
	paymentSetting.ComplianceConfirmed = true
	paymentSetting.ComplianceTermsVersion = operation_setting.CurrentComplianceTermsVersion
}

func TestStripeWebhookEnabledRequiresTopUpAndWebhookConfig(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	originalAPISecret := setting.StripeApiSecret
	originalWebhookSecret := setting.StripeWebhookSecret
	originalPriceID := setting.StripePriceId
	t.Cleanup(func() {
		setting.StripeApiSecret = originalAPISecret
		setting.StripeWebhookSecret = originalWebhookSecret
		setting.StripePriceId = originalPriceID
	})

	setting.StripeWebhookSecret = ""
	setting.StripeApiSecret = "sk_test_123"
	setting.StripePriceId = "price_123"
	require.False(t, isStripeWebhookEnabled())

	setting.StripeWebhookSecret = "whsec_test"
	require.True(t, isStripeWebhookEnabled())

	setting.StripePriceId = ""
	require.False(t, isStripeWebhookEnabled())
}

func TestCreemWebhookEnabledRequiresTopUpAndWebhookConfig(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	originalAPIKey := setting.CreemApiKey
	originalProducts := setting.CreemProducts
	originalWebhookSecret := setting.CreemWebhookSecret
	t.Cleanup(func() {
		setting.CreemApiKey = originalAPIKey
		setting.CreemProducts = originalProducts
		setting.CreemWebhookSecret = originalWebhookSecret
	})

	setting.CreemWebhookSecret = ""
	setting.CreemApiKey = "creem_api_key"
	setting.CreemProducts = `[{"productId":"prod_123"}]`
	require.False(t, isCreemWebhookEnabled())

	setting.CreemWebhookSecret = "creem_secret"
	require.True(t, isCreemWebhookEnabled())

	setting.CreemProducts = "[]"
	require.False(t, isCreemWebhookEnabled())
}

func TestWaffoWebhookEnabledRequiresTopUpAndWebhookConfig(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	originalEnabled := setting.WaffoEnabled
	originalSandbox := setting.WaffoSandbox
	originalAPIKey := setting.WaffoApiKey
	originalPrivateKey := setting.WaffoPrivateKey
	originalPublicCert := setting.WaffoPublicCert
	originalSandboxAPIKey := setting.WaffoSandboxApiKey
	originalSandboxPrivateKey := setting.WaffoSandboxPrivateKey
	originalSandboxPublicCert := setting.WaffoSandboxPublicCert
	t.Cleanup(func() {
		setting.WaffoEnabled = originalEnabled
		setting.WaffoSandbox = originalSandbox
		setting.WaffoApiKey = originalAPIKey
		setting.WaffoPrivateKey = originalPrivateKey
		setting.WaffoPublicCert = originalPublicCert
		setting.WaffoSandboxApiKey = originalSandboxAPIKey
		setting.WaffoSandboxPrivateKey = originalSandboxPrivateKey
		setting.WaffoSandboxPublicCert = originalSandboxPublicCert
	})

	setting.WaffoEnabled = true
	setting.WaffoSandbox = false
	setting.WaffoApiKey = ""
	setting.WaffoPrivateKey = "private"
	setting.WaffoPublicCert = "public"
	require.False(t, isWaffoWebhookEnabled())

	setting.WaffoApiKey = "api"
	require.True(t, isWaffoWebhookEnabled())

	setting.WaffoEnabled = false
	require.False(t, isWaffoWebhookEnabled())

	setting.WaffoEnabled = true
	setting.WaffoSandbox = true
	setting.WaffoSandboxApiKey = ""
	setting.WaffoSandboxPrivateKey = "sandbox_private"
	setting.WaffoSandboxPublicCert = "sandbox_public"
	require.False(t, isWaffoWebhookEnabled())

	setting.WaffoSandboxApiKey = "sandbox_api"
	require.True(t, isWaffoWebhookEnabled())
}

func TestWaffoPancakeWebhookEnabledRequiresTopUpAndWebhookConfig(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	originalMerchantID := setting.WaffoPancakeMerchantID
	originalPrivateKey := setting.WaffoPancakePrivateKey
	originalProductID := setting.WaffoPancakeProductID
	t.Cleanup(func() {
		setting.WaffoPancakeMerchantID = originalMerchantID
		setting.WaffoPancakePrivateKey = originalPrivateKey
		setting.WaffoPancakeProductID = originalProductID
	})

	// Presence of all three credentials enables the gateway. Webhook public
	// keys are bundled in the SDK and there is no separate Enabled toggle —
	// clear any of the three fields to disable.
	setting.WaffoPancakeMerchantID = ""
	setting.WaffoPancakePrivateKey = "private"
	setting.WaffoPancakeProductID = "product"
	require.False(t, isWaffoPancakeWebhookEnabled())

	setting.WaffoPancakeMerchantID = "merchant"
	require.True(t, isWaffoPancakeWebhookEnabled())

	setting.WaffoPancakeProductID = ""
	require.False(t, isWaffoPancakeWebhookEnabled())

	setting.WaffoPancakeProductID = "product"
	setting.WaffoPancakePrivateKey = ""
	require.False(t, isWaffoPancakeWebhookEnabled())
}

func TestEpayWebhookRemainsEnabledForPendingOrders(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	originalPayAddress := operation_setting.PayAddress
	originalEpayID := operation_setting.EpayId
	originalEpayKey := operation_setting.EpayKey
	originalPayMethods := operation_setting.PayMethods
	originalGateways := operation_setting.GetEpayGateways()
	t.Cleanup(func() {
		operation_setting.PayAddress = originalPayAddress
		operation_setting.EpayId = originalEpayID
		operation_setting.EpayKey = originalEpayKey
		operation_setting.PayMethods = originalPayMethods
		operation_setting.SetEpayGateways(originalGateways)
	})
	operation_setting.SetEpayGateways(nil)

	operation_setting.PayAddress = "https://pay.example.com"
	operation_setting.EpayId = "epay_id"
	operation_setting.EpayKey = ""
	operation_setting.PayMethods = []map[string]string{{"type": "alipay"}}
	require.False(t, isEpayWebhookEnabled())

	operation_setting.EpayKey = "epay_key"
	require.True(t, isEpayWebhookEnabled())

	operation_setting.PayMethods = nil
	require.False(t, isEpayTopUpEnabled())
	require.True(t, isEpayWebhookEnabled())

	operation_setting.PayAddress = ""
	operation_setting.EpayId = ""
	operation_setting.EpayKey = ""
	operation_setting.SetEpayGateways([]operation_setting.EpayGateway{{
		ID: "primary", Name: "Primary", Address: "https://pay.example.com",
		MerchantID: "merchant", Key: "secret", Enabled: false,
	}})
	require.False(t, isEpayTopUpEnabled())
	require.True(t, isEpayWebhookEnabled())
}

func TestEpayLegacyOrderUsesDefaultGatewayAfterMigration(t *testing.T) {
	previousAddress := operation_setting.PayAddress
	previousID := operation_setting.EpayId
	previousKey := operation_setting.EpayKey
	previousGateways := operation_setting.GetEpayGateways()
	t.Cleanup(func() {
		operation_setting.PayAddress = previousAddress
		operation_setting.EpayId = previousID
		operation_setting.EpayKey = previousKey
		operation_setting.SetEpayGateways(previousGateways)
	})

	operation_setting.PayAddress = ""
	operation_setting.EpayId = ""
	operation_setting.EpayKey = ""
	operation_setting.SetEpayGateways([]operation_setting.EpayGateway{{
		ID: "default", Name: "Epay", Address: "https://pay.example.com",
		MerchantID: "merchant", Key: "old-secret", Enabled: false,
	}})

	require.NotNil(t, getEpayClientForStoredGateway(""))
	require.NotNil(t, getEpayClientForStoredGateway("default"))
	require.Nil(t, getEpayClientForStoredGateway("unknown"))
}

func TestEpayGatewayOptionRequiresDedicatedEndpoint(t *testing.T) {
	response := httptest.NewRecorder()
	context, _ := gin.CreateTestContext(response)
	context.Request = httptest.NewRequest(http.MethodPut, "/api/option/", strings.NewReader(`{"key":"EpayGateways","value":"[]"}`))

	UpdateOption(context)

	var payload struct {
		Success bool `json:"success"`
	}
	require.NoError(t, common.Unmarshal(response.Body.Bytes(), &payload))
	require.False(t, payload.Success)
}

func TestUpdateOptionRejectsOriginIPCallbackAddress(t *testing.T) {
	for _, callbackAddress := range []string{
		"http://203.0.113.20:3000",
		"https://[2001:db8::1]",
		"http://localhost:3000",
		"https://gateway.example.com/api/user/epay/notify",
	} {
		t.Run(callbackAddress, func(t *testing.T) {
			body, err := common.Marshal(OptionUpdateRequest{
				Key:   "CustomCallbackAddress",
				Value: callbackAddress,
			})
			require.NoError(t, err)
			recorder := httptest.NewRecorder()
			context, _ := gin.CreateTestContext(recorder)
			context.Request = httptest.NewRequest(http.MethodPut, "/api/option/", strings.NewReader(string(body)))

			UpdateOption(context)

			assert.Contains(t, recorder.Body.String(), `"success":false`)
			assert.Contains(t, recorder.Body.String(), "IP 地址")
		})
	}
}

func TestEpayGatewayLostKeyCanBeReplacedWithoutExposingSecrets(t *testing.T) {
	oldDB, oldOptions, oldSecret := model.DB, common.OptionMap, common.ConfigEncryptionSecret
	oldGateways := operation_setting.GetEpayGateways()
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	require.NoError(t, err)
	require.NoError(t, db.AutoMigrate(&model.Option{}))
	sqlDB, err := db.DB()
	require.NoError(t, err)
	model.DB, common.OptionMap = db, map[string]string{}
	common.ConfigEncryptionSecret = "recovery-api-test-secret"
	operation_setting.SetEpayGateways([]operation_setting.EpayGateway{{
		ID: "primary", Name: "Primary", Address: "https://pay.example.com", MerchantID: "merchant",
		EncryptedKey: "v1.lost-key-ciphertext", Enabled: true,
	}})
	t.Cleanup(func() {
		model.DB, common.OptionMap, common.ConfigEncryptionSecret = oldDB, oldOptions, oldSecret
		operation_setting.SetEpayGateways(oldGateways)
		require.NoError(t, sqlDB.Close())
	})

	response := httptest.NewRecorder()
	context, _ := gin.CreateTestContext(response)
	GetEpayGatewayConfig(context)
	assert.Contains(t, response.Body.String(), `"key_set":false`)
	assert.Contains(t, response.Body.String(), `"id":"primary"`)
	assert.NotContains(t, response.Body.String(), "lost-key-ciphertext")

	for _, key := range []string{"", "replacement-merchant-secret"} {
		input, err := common.Marshal(map[string]any{"gateways": []epayGatewayInput{{
			ID: "primary", Name: "Primary", Address: "https://pay.example.com", MerchantID: "merchant", Key: key, Enabled: true,
		}}})
		require.NoError(t, err)
		response = httptest.NewRecorder()
		context, _ = gin.CreateTestContext(response)
		context.Request = httptest.NewRequest(http.MethodPut, "/api/option/epay_gateways", strings.NewReader(string(input)))
		UpdateEpayGatewayConfig(context)
		if key == "" {
			assert.Equal(t, http.StatusBadRequest, response.Code)
			assert.Contains(t, response.Body.String(), "重新填写")
			continue
		}
		assert.Equal(t, http.StatusOK, response.Code)
		assert.Contains(t, response.Body.String(), `"success":true`)
		assert.Contains(t, response.Body.String(), `"key_set":true`)
		assert.NotContains(t, response.Body.String(), key)
		var saved model.Option
		require.NoError(t, db.Where(&model.Option{Key: operation_setting.EpayGatewaysOptionKey}).First(&saved).Error)
		assert.NotContains(t, saved.Value, key)
		assert.Contains(t, saved.Value, "v2.")
		gateways, err := operation_setting.ParseEpayGateways(saved.Value)
		require.NoError(t, err)
		assert.Equal(t, key, gateways[0].Key)
	}
}

func TestTopUpInfoHidesEpayMethodsWithoutEnabledGateway(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	previousAddress := operation_setting.PayAddress
	previousID := operation_setting.EpayId
	previousKey := operation_setting.EpayKey
	previousMethods := operation_setting.PayMethods
	previousGateways := operation_setting.GetEpayGateways()
	t.Cleanup(func() {
		operation_setting.PayAddress = previousAddress
		operation_setting.EpayId = previousID
		operation_setting.EpayKey = previousKey
		operation_setting.PayMethods = previousMethods
		operation_setting.SetEpayGateways(previousGateways)
	})
	operation_setting.PayAddress = ""
	operation_setting.EpayId = ""
	operation_setting.EpayKey = ""
	operation_setting.PayMethods = []map[string]string{{"name": "Alipay", "type": "alipay"}}
	operation_setting.SetEpayGateways([]operation_setting.EpayGateway{{
		ID: "disabled", Name: "Disabled", Address: "https://pay.example.com",
		MerchantID: "merchant", Key: "secret", Enabled: false,
	}})

	response := httptest.NewRecorder()
	context, _ := gin.CreateTestContext(response)
	context.Request = httptest.NewRequest(http.MethodGet, "/api/user/topup/info", nil)
	GetTopUpInfo(context)

	var payload struct {
		Data struct {
			PayMethods []map[string]string `json:"pay_methods"`
		} `json:"data"`
	}
	require.NoError(t, common.Unmarshal(response.Body.Bytes(), &payload))
	for _, method := range payload.Data.PayMethods {
		require.NotEqual(t, "alipay", method["type"])
	}
}

func TestEpayMethodsUseConfiguredGateways(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	previousMethods := operation_setting.PayMethods
	previousGateways := operation_setting.GetEpayGateways()
	t.Cleanup(func() {
		operation_setting.PayMethods = previousMethods
		operation_setting.SetEpayGateways(previousGateways)
	})
	operation_setting.PayMethods = []map[string]string{
		{"name": "WeChat", "type": "wxpay", "gateway_id": "primary"},
		{"name": "WeChat backup", "type": "wxpay", "gateway_id": "backup"},
	}
	operation_setting.SetEpayGateways([]operation_setting.EpayGateway{
		{ID: "primary", Name: "Primary", Address: "https://primary.example.com", MerchantID: "merchant-primary", Key: "secret-primary", Enabled: true},
		{ID: "backup", Name: "Backup", Address: "https://backup.example.com", MerchantID: "merchant-backup", Key: "secret-backup", Enabled: true},
	})

	require.True(t, operation_setting.IsPayMethodAvailableForGateway("wxpay", "primary"))
	require.True(t, operation_setting.IsPayMethodAvailableForGateway("wxpay", "backup"))
	require.False(t, operation_setting.IsPayMethodAvailableForGateway("wxpay", "other"))

	response := httptest.NewRecorder()
	context, _ := gin.CreateTestContext(response)
	context.Request = httptest.NewRequest(http.MethodGet, "/api/user/topup/info", nil)
	GetTopUpInfo(context)
	var payload struct {
		Data struct {
			PayMethods []map[string]string `json:"pay_methods"`
		} `json:"data"`
	}
	require.NoError(t, common.Unmarshal(response.Body.Bytes(), &payload))
	var epayMethods []map[string]string
	for _, method := range payload.Data.PayMethods {
		if method["type"] == "wxpay" {
			epayMethods = append(epayMethods, method)
		}
	}
	require.Equal(t, []map[string]string{
		{"name": "WeChat", "type": "wxpay", "gateway_id": "primary"},
		{"name": "WeChat backup", "type": "wxpay", "gateway_id": "backup"},
	}, epayMethods)

	gateways := operation_setting.GetEpayGateways()
	gateways[1].Enabled = false
	operation_setting.SetEpayGateways(gateways)
	require.True(t, isEpayTopUpEnabled())
	response = httptest.NewRecorder()
	context, _ = gin.CreateTestContext(response)
	context.Request = httptest.NewRequest(http.MethodGet, "/api/user/topup/info", nil)
	GetTopUpInfo(context)
	require.NoError(t, common.Unmarshal(response.Body.Bytes(), &payload))
	for _, method := range payload.Data.PayMethods {
		require.NotEqual(t, "backup", method["gateway_id"])
	}
}
