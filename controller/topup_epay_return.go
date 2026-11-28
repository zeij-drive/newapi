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
	"fmt"
	"net/http"
	"time"

	"github.com/Calcium-Ion/go-epay/epay"
	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/logger"
	"github.com/QuantumNous/new-api/model"
	"github.com/gin-gonic/gin"
)

// EpayReturn handles the browser callback configured in Epay's return_url.
// It is intentionally anonymous because the payment provider may return in a
// browser without the original New API session cookie. The URL capability,
// Epay's own signature, exact order fields, and the database idempotency guard
// jointly authorize settlement.
func EpayReturn(c *gin.Context) {
	secureEpayUserCallbackResponse(c)
	if !isEpayUserCallbackEnabled() {
		epayUserCallbackFailure(c, "/usage-logs")
		return
	}

	params, expiry, token, ok := parseEpayUserCallbackParams(c)
	if !ok {
		epayUserCallbackFailure(c, "/usage-logs")
		return
	}

	topUp := model.GetTopUpByTradeNo(params["out_trade_no"])
	if topUp == nil || !verifyEpayUserCallback("topup", params["out_trade_no"], topUp.PaymentGateway, expiry, token, time.Now()) {
		epayUserCallbackFailure(c, "/usage-logs")
		return
	}

	client := getEpayClientForStoredGateway(topUp.PaymentGateway)
	if client == nil {
		epayUserCallbackFailure(c, "/usage-logs")
		return
	}
	verifyInfo, err := client.Verify(params)
	if err != nil || !verifyInfo.VerifyStatus || verifyInfo.ServiceTradeNo != topUp.TradeNo || verifyInfo.Type != topUp.PaymentMethod || !epayCallbackMatchesOrder(client, params, topUp.Money) {
		epayUserCallbackFailure(c, "/usage-logs")
		return
	}

	switch verifyInfo.TradeStatus {
	case epay.StatusTradeSuccess:
		LockOrder(verifyInfo.ServiceTradeNo)
		defer UnlockOrder(verifyInfo.ServiceTradeNo)
		_, err = model.RechargeEpay(verifyInfo.ServiceTradeNo, verifyInfo.Type, c.ClientIP())
		if err != nil {
			logger.LogWarn(c.Request.Context(), fmt.Sprintf("易支付用户回调充值失败 trade_no=%s client_ip=%s error=%q", verifyInfo.ServiceTradeNo, c.ClientIP(), err.Error()))
			epayUserCallbackFailure(c, "/usage-logs")
			return
		}
		c.Redirect(http.StatusFound, paymentReturnPath("/usage-logs?pay=success"))
	default:
		if topUp.Status == common.TopUpStatusSuccess {
			c.Redirect(http.StatusFound, paymentReturnPath("/usage-logs?pay=success"))
			return
		}
		c.Redirect(http.StatusFound, paymentReturnPath("/usage-logs?pay=pending"))
	}
}
