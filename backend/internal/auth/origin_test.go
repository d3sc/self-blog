package auth

import (
	"github.com/gin-gonic/gin"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestLoginOriginBoundary(t *testing.T) {
	gin.SetMode(gin.TestMode)
	s := &Service{TrustedOrigins: []string{"https://blog.d3sc.my.id", "http://localhost:3000", "http://127.0.0.1:3000"}}
	for _, tc := range []struct {
		origin string
		status int
	}{
		{"https://blog.d3sc.my.id", 400}, {"http://localhost:3000", 400}, {"http://127.0.0.1:3000", 400},
		{"https://attacker.test", 403}, {"https://blog.d3sc.my.id.attacker.test", 403}, {"http://blog.d3sc.my.id", 403}, {"null", 403},
	} {
		t.Run(tc.origin, func(t *testing.T) {
			w := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(w)
			c.Request = httptest.NewRequest("POST", "/api/v1/auth/login", strings.NewReader("{}"))
			c.Request.Header.Set("Content-Type", "application/json")
			c.Request.Header.Set("Origin", tc.origin)
			s.Login(c)
			if w.Code != tc.status {
				t.Fatalf("status %d, wanted %d", w.Code, tc.status)
			}
		})
	}
}

func TestCSRFStillRequiredForTrustedOrigin(t *testing.T) {
	gin.SetMode(gin.TestMode)
	s := &Service{TrustedOrigins: []string{"https://blog.d3sc.my.id"}}
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest("POST", "/api/v1/auth/logout", nil)
	c.Request.Header.Set("Origin", "https://blog.d3sc.my.id")
	s.CSRF(c)
	if w.Code != 403 || !strings.Contains(w.Body.String(), "csrf_failed") {
		t.Fatal("missing CSRF accepted")
	}
}
