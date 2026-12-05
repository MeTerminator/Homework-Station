package router

import (
	"fmt"
	"log"
	"strings"

	"homework-station/internal/config"
	"homework-station/internal/frontend"
	"homework-station/internal/http/handler"
	"homework-station/internal/http/middleware"

	"github.com/gin-gonic/gin"
)

func New(h *handler.Handler, output *log.Logger, cfg config.Config) (*gin.Engine, error) {
	r := gin.New()
	limiter := middleware.NewRateLimiter()
	r.RemoteIPHeaders = []string{"X-Forwarded-For", "X-Real-IP"}
	if err := r.SetTrustedProxies(cfg.TrustedProxies); err != nil {
		return nil, fmt.Errorf("TRUSTED_PROXIES 必须为 IP 地址或 CIDR: %w", err)
	}
	r.Use(gin.Recovery(), gin.LoggerWithWriter(output.Writer()), middleware.Security(cfg.FrontendOrigins))
	r.GET("/api/health", func(c *gin.Context) { c.JSON(200, gin.H{"ok": true}) })
	r.GET("/api/public-settings", func(c *gin.Context) {
		c.JSON(200, gin.H{"qq_binding_instructions": h.Settings.Get("qq_binding_instructions"), "site_title": h.Settings.Get("site_title"), "browser_title": h.Settings.Get("browser_title"), "site_logo": h.Settings.Get("site_logo"), "site_icon": h.Settings.Get("site_icon"), "registration_enabled": h.Settings.Get("registration_enabled"), "realname_student_no_placeholder": h.Settings.Get("realname_student_no_placeholder"), "realname_enabled": strings.TrimSpace(h.Settings.Get("realname_api_url")) != ""})
	})
	r.GET("/api/branding/:name", h.BrandingImage)
	r.GET("/api/captcha", h.CaptchaHandler)
	r.POST("/api/register", limiter.Middleware(), h.Register)
	r.POST("/api/login", limiter.Middleware(), h.Login)
	r.POST("/api/logout", h.Logout)
	r.POST("/api/bot/replies", middleware.NewRateLimiter().Middleware(), h.CreateQQReply)
	a := r.Group("/api", middleware.Auth(h.DB, h.SessionSecret))
	a.GET("/me", h.Me)
	a.PATCH("/me", h.UpdateMe)
	a.POST("/me/password", h.ChangePassword)
	a.POST("/me/avatar", h.UploadAvatar)
	a.POST("/me/bind/real", h.BindReal)
	a.POST("/me/bind/qq", h.BindQQ)
	a.GET("/categories", h.ListCategories)
	a.GET("/assignments", h.ListAssignments)
	a.GET("/assignments/:id", h.GetAssignment)
	a.GET("/assignments/:id/submissions", h.ListSubmissions)
	a.POST("/assignments/:id/submissions", h.CreateSubmission)
	a.POST("/submissions/:id/withdraw", h.WithdrawSubmission)
	a.GET("/submissions/:id/reviews", h.ListReviews)
	a.POST("/submissions/:id/reviews", h.CreateReview)
	a.POST("/uploads", h.InitUpload)
	a.GET("/uploads/:id", h.UploadStatus)
	a.PUT("/uploads/:id/chunks/:index", h.PutChunk)
	a.POST("/uploads/:id/complete", h.CompleteUpload)
	a.GET("/attachments", h.ListOwnAttachments)
	a.DELETE("/attachments/:id", h.DeleteOwnAttachment)
	a.GET("/attachments/:id/download", h.DownloadAttachment)
	ad := a.Group("/admin", middleware.AdminOnly())
	ad.GET("/overview", h.Overview)
	ad.POST("/settings/notifications/resend-all", h.ResendAllReviewNotifications)
	ad.POST("/reviews/:id/notification/resend", h.ResendReviewNotification)
	ad.GET("/settings", h.GetSettings)
	ad.PUT("/settings", h.PutSettings)
	ad.POST("/settings/images", h.UploadBrandingImage)
	ad.POST("/categories", h.SaveCategory)
	ad.PUT("/categories/:id", h.SaveCategory)
	ad.DELETE("/categories/:id", h.DeleteCategory)
	ad.GET("/assignments", h.ListAssignments)
	ad.GET("/assignments/:id/submissions", h.ListAdminAssignmentSubmissions)
	ad.POST("/assignments", h.SaveAssignment)
	ad.PUT("/assignments/:id", h.SaveAssignment)
	ad.DELETE("/assignments/:id", h.DeleteAssignment)
	ad.GET("/users", h.ListUsers)
	ad.GET("/users/:id", h.GetUser)
	ad.PATCH("/users/:id", h.UpdateUser)
	ad.POST("/users/:id/unbind/:kind", h.Unbind)
	ad.GET("/attachments", h.ListAllAttachments)
	ad.DELETE("/attachments/:id", h.DeleteAttachment)
	ad.GET("/submissions", h.ListAllSubmissions)
	ad.DELETE("/submissions/:id", h.DeleteSubmission)
	r.NoRoute(frontendHandler(frontend.Files()))
	return r, nil
}
