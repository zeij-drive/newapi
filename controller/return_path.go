package controller

import (
	"strings"

	"github.com/QuantumNous/new-api/service"
	"github.com/QuantumNous/new-api/setting/system_setting"
)

func paymentReturnPath(suffix string) string {
	if base, err := parsePublicCallbackURL(system_setting.ServerAddress); err == nil {
		return strings.TrimRight(base.String(), "/") + suffix
	}
	if base, err := parsePublicCallbackURL(service.GetCallbackAddress()); err == nil {
		return strings.TrimRight(base.String(), "/") + suffix
	}
	return suffix
}
