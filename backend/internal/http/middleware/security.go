package middleware

import (
	"net/http"
	"net/url"
	"strings"

	"homework-station/internal/http/response"

	"github.com/gin-gonic/gin"
)

func Security(frontendOrigins []string) gin.HandlerFunc {
	trusted := make(map[string]bool, len(frontendOrigins))
	for _, value := range frontendOrigins {
		origin := strings.TrimSpace(value)
		u, err := url.Parse(origin)
		if err == nil && (u.Scheme == "http" || u.Scheme == "https") && u.Host != "" &&
			u.User == nil && u.Path == "" && !u.ForceQuery && u.RawQuery == "" && u.Fragment == "" {
			trusted[origin] = true
		}
	}

	return func(c *gin.Context) {
		c.Header("X-Content-Type-Options", "nosniff")
		if strings.HasPrefix(c.GetHeader("Content-Type"), "application/json") {
			c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 3*1024*1024)
		}
		c.Header("Referrer-Policy", "same-origin")
		c.Header("X-Frame-Options", "DENY")
		path := c.Request.URL.Path
		isAPI := strings.HasPrefix(path, "/api/")
		corsPath := isAPI || strings.HasPrefix(path, "/assets/") || strings.HasPrefix(path, "/pdfjs/")
		origin := c.GetHeader("Origin")
		crossOriginAllowed := corsPath && trusted[origin]
		if corsPath && len(trusted) > 0 {
			c.Writer.Header().Add("Vary", "Origin")
		}
		if crossOriginAllowed {
			c.Header("Access-Control-Allow-Origin", origin)
			if isAPI {
				c.Header("Access-Control-Allow-Credentials", "true")
				c.Header("Access-Control-Expose-Headers", "Accept-Ranges, Content-Range, Content-Encoding")
			}
			if c.Request.Method == http.MethodOptions && c.GetHeader("Access-Control-Request-Method") != "" {
				c.Header("Access-Control-Allow-Methods", "GET, HEAD, POST, PUT, PATCH, DELETE")
				c.Header("Access-Control-Allow-Headers", "Content-Type, Range")
				c.AbortWithStatus(http.StatusNoContent)
				return
			}
		}
		if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead {
			if origin != "" && !(isAPI && crossOriginAllowed) {
				u, e := url.Parse(origin)
				if e != nil || u.Host != c.Request.Host {
					response.Error(c, 403, "来源校验失败")
					return
				}
			}
		}
		c.Next()
	}
}
