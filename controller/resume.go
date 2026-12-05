package controller

import (
	"github.com/QuantumNous/new-api/relay/resume"
	"github.com/gin-gonic/gin"
)

func ResumeRelayStream(c *gin.Context) {
	resume.Serve(c, c.GetInt("id"), c.GetInt("token_id"))
}
