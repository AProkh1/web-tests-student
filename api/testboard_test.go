package api_test

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"io"
	"mime"
	"mime/multipart"
	"net/http"
	"net/url"
	"os"
	"strings"
	"testing"
	"time"
)

type apiClient struct {
	base  string
	token string
	http  *http.Client
}

// Identify requests from this course project in the stand’s access logs.
const userAgent = "TestBoard-Course-QA/1.0 (+https://github.com/AProkh1/web-tests-student)"

func client() apiClient {
	base := os.Getenv("BASE_URL")
	if base == "" {
		base = "https://testboard.avito.com"
	}
	return apiClient{base: strings.TrimRight(base, "/") + "/api/v1", http: &http.Client{Timeout: 15 * time.Second}}
}

// Check the wire response before decoding it. Never print tokens or login responses.
func (c apiClient) call(t *testing.T, method, path, contentType string, body io.Reader, status int, out any) {
	t.Helper()
	req, err := http.NewRequest(method, c.base+path, body)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("User-Agent", userAgent)
	if c.token != "" {
		req.Header.Set("Authorization", "Bearer "+c.token)
	}
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	res, err := c.http.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	if res.StatusCode != status {
		t.Fatalf("%s %s: got HTTP %d, want %d", method, path, res.StatusCode, status)
	}
	raw, err := io.ReadAll(res.Body)
	if err != nil {
		t.Fatal(err)
	}
	if status == http.StatusNoContent {
		if len(raw) != 0 {
			t.Fatalf("%s %s: expected an empty body", method, path)
		}
		return
	}
	media, _, err := mime.ParseMediaType(res.Header.Get("Content-Type"))
	if err != nil || media != "application/json" {
		t.Fatalf("%s %s: expected application/json, got %q", method, path, res.Header.Get("Content-Type"))
	}
	if err := json.Unmarshal(raw, out); err != nil {
		t.Fatalf("%s %s: %v", method, path, err)
	}
}

func (c apiClient) postJSON(t *testing.T, path string, fields map[string]string, status int, out any) {
	t.Helper()
	data, err := json.Marshal(fields)
	if err != nil {
		t.Fatal(err)
	}
	c.call(t, "POST", path, "application/json", bytes.NewReader(data), status, out)
}

func randomTag(t *testing.T) string {
	t.Helper()
	b := make([]byte, 12)
	if _, err := rand.Read(b); err != nil {
		t.Fatal(err)
	}
	return hex.EncodeToString(b)
}

func session(t *testing.T, path string, fields map[string]string, status int) apiClient {
	t.Helper()
	c := client()
	var result struct{ Token string }
	c.postJSON(t, path, fields, status, &result)
	if result.Token == "" {
		t.Fatalf("no session token from %s", path)
	}
	c.token = result.Token
	return c
}

func newViewer(t *testing.T) apiClient {
	t.Helper()
	return session(t, "/auth/register", map[string]string{
		"email": "qa-history-" + randomTag(t) + "@example.com", "first_name": "Тест", "password": "Qa9-" + randomTag(t),
	}, http.StatusCreated)
}

func publisher(t *testing.T) apiClient {
	t.Helper()
	email, password := os.Getenv("E2E_USER_EMAIL"), os.Getenv("E2E_USER_PASSWORD")
	if email == "" || password == "" {
		t.Fatal("export E2E_USER_EMAIL and E2E_USER_PASSWORD for the test publisher")
	}
	return session(t, "/auth/login", map[string]string{"email": email, "password": password}, http.StatusOK)
}

type advertisement struct {
	ID       string
	Title    string
	Price    float64
	Quantity int
}

func (c apiClient) publish(t *testing.T) advertisement {
	t.Helper()
	ad := advertisement{Title: "История " + randomTag(t), Price: 125, Quantity: 2}
	var buf bytes.Buffer
	form := multipart.NewWriter(&buf)
	fields := map[string]string{"title": ad.Title, "description": "Учебная карточка для теста истории.", "price": "125", "quantity": "2"}
	for key, value := range fields {
		if err := form.WriteField(key, value); err != nil {
			t.Fatal(err)
		}
	}
	photo, err := os.ReadFile("../assets/test-photo.png")
	if err != nil {
		t.Fatal(err)
	}
	part, err := form.CreateFormFile("photos", "test-photo.png")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := part.Write(photo); err != nil {
		t.Fatal(err)
	}
	if err := form.Close(); err != nil {
		t.Fatal(err)
	}
	var result struct{ ID string }
	c.call(t, "POST", "/advertisement", form.FormDataContentType(), &buf, http.StatusCreated, &result)
	if result.ID == "" {
		t.Fatal("missing id in the new advertisement")
	}
	ad.ID = result.ID
	t.Cleanup(func() {
		c.call(t, "DELETE", "/advertisement?id="+url.QueryEscape(ad.ID), "", nil, http.StatusNoContent, nil)
	})
	return ad
}
