package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestFrontendOrigins(t *testing.T) {
	const origin = "https://homework.example.test"
	r := gin.New()
	r.Use(Security([]string{origin, "*"}))
	r.POST("/api/login", func(c *gin.Context) { c.Status(http.StatusOK) })
	r.GET("/assets/app.js", func(c *gin.Context) { c.Status(http.StatusOK) })

	tests := []struct {
		name, method, path, origin string
		code                       int
		credentials                bool
	}{
		{"allowed preflight", "OPTIONS", "/api/login", origin, 204, true},
		{"allowed login", "POST", "/api/login", origin, 200, true},
		{"untrusted login", "POST", "/api/login", "https://untrusted.example.test", 403, false},
		{"same origin login", "POST", "/api/login", "https://api.example.test", 200, false},
		{"allowed asset", "GET", "/assets/app.js", origin, 200, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(tt.method, "https://api.example.test"+tt.path, nil)
			req.Header.Set("Origin", tt.origin)
			if tt.method == "OPTIONS" {
				req.Header.Set("Access-Control-Request-Method", "POST")
				req.Header.Set("Access-Control-Request-Headers", "content-type")
			}
			res := httptest.NewRecorder()
			r.ServeHTTP(res, req)
			wantOrigin := ""
			if tt.origin == origin {
				wantOrigin = origin
			}
			if res.Code != tt.code || res.Header().Get("Access-Control-Allow-Origin") != wantOrigin ||
				(res.Header().Get("Access-Control-Allow-Credentials") == "true") != tt.credentials {
				t.Fatalf("status = %d, headers = %v", res.Code, res.Header())
			}
		})
	}
}
