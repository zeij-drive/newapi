package controller

import (
	"testing"

	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/QuantumNous/new-api/setting/system_setting"
	"github.com/stretchr/testify/assert"
)

func TestPaymentReturnPathUsesDefaultDashboardRoutes(t *testing.T) {
	previousAddress := system_setting.ServerAddress
	system_setting.ServerAddress = "https://dashboard.example.com/"
	t.Cleanup(func() { system_setting.ServerAddress = previousAddress })

	assert.Equal(
		t,
		"https://dashboard.example.com/wallet?pay=success",
		paymentReturnPath("/wallet?pay=success"),
	)
	assert.Equal(
		t,
		"https://dashboard.example.com/usage-logs",
		paymentReturnPath("/usage-logs"),
	)
}

func TestPaymentReturnPathUsesPublicCallbackHostnameWhenServerAddressIsAnIP(t *testing.T) {
	previousServerAddress := system_setting.ServerAddress
	previousCallbackAddress := operation_setting.CustomCallbackAddress
	system_setting.ServerAddress = "http://203.0.113.20:3000"
	operation_setting.CustomCallbackAddress = "https://pay.example.com/"
	t.Cleanup(func() {
		system_setting.ServerAddress = previousServerAddress
		operation_setting.CustomCallbackAddress = previousCallbackAddress
	})

	assert.Equal(t, "https://pay.example.com/wallet?pay=success", paymentReturnPath("/wallet?pay=success"))
}

func TestPaymentReturnPathPrefersPublicSiteAddress(t *testing.T) {
	previousServerAddress := system_setting.ServerAddress
	previousCallbackAddress := operation_setting.CustomCallbackAddress
	system_setting.ServerAddress = "https://www.example.com/"
	operation_setting.CustomCallbackAddress = "https://callback.example.com"
	t.Cleanup(func() {
		system_setting.ServerAddress = previousServerAddress
		operation_setting.CustomCallbackAddress = previousCallbackAddress
	})

	assert.Equal(t, "https://www.example.com/wallet?pay=success", paymentReturnPath("/wallet?pay=success"))
}

func TestPaymentReturnPathPreservesPublicSiteBasePath(t *testing.T) {
	previousServerAddress := system_setting.ServerAddress
	previousCallbackAddress := operation_setting.CustomCallbackAddress
	system_setting.ServerAddress = "https://www.example.com/newapi/"
	operation_setting.CustomCallbackAddress = "https://callback.example.com"
	t.Cleanup(func() {
		system_setting.ServerAddress = previousServerAddress
		operation_setting.CustomCallbackAddress = previousCallbackAddress
	})

	assert.Equal(t, "https://www.example.com/newapi/wallet?pay=success", paymentReturnPath("/wallet?pay=success"))
}

func TestPaymentReturnPathNeverBuildsRedirectWithAnIPLiteral(t *testing.T) {
	previousServerAddress := system_setting.ServerAddress
	previousCallbackAddress := operation_setting.CustomCallbackAddress
	system_setting.ServerAddress = "http://203.0.113.20:3000"
	operation_setting.CustomCallbackAddress = "http://[2001:db8::1]"
	t.Cleanup(func() {
		system_setting.ServerAddress = previousServerAddress
		operation_setting.CustomCallbackAddress = previousCallbackAddress
	})

	assert.Equal(t, "/wallet?pay=success", paymentReturnPath("/wallet?pay=success"))
}
