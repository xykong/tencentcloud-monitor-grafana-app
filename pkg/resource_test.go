package main

import (
	"net/http"
	"testing"

	"github.com/TencentCloud/tencentcloud-monitor-grafana-app/pkg/common"
)

func TestPrepareMonitorProxyV3QueryAcceptsCanonicalMonitorRequest(t *testing.T) {
	query := signOpts{
		Host:    "monitor.tencentcloudapi.com",
		Service: "monitor",
		Version: "2018-07-24",
		Action:  "GetMonitorData",
		Region:  "ap-guangzhou",
		Method:  http.MethodPost,
		Uri:     "/",
		Query:   "",
		Body:    `{"Namespace":"QCE/CKAFKA"}`,
		Headers: map[string]string{
			"content-type": "application/json",
			"host":         "monitor.tencentcloudapi.com",
		},
	}

	if err := prepareMonitorProxyV3Query(&query, common.ApiOpts{}); err != nil {
		t.Fatalf("prepareMonitorProxyV3Query returned error: %v", err)
	}

	if query.Host != "monitor.tencentcloudapi.com" {
		t.Fatalf("Host = %q, want monitor.tencentcloudapi.com", query.Host)
	}
	if query.Method != http.MethodPost || query.Uri != "/" || query.Query != "" {
		t.Fatalf("unexpected request shape: method=%q uri=%q query=%q", query.Method, query.Uri, query.Query)
	}
	if query.Headers["content-type"] != "application/json" || query.Headers["host"] != "monitor.tencentcloudapi.com" {
		t.Fatalf("unexpected canonical headers: %#v", query.Headers)
	}
}

func TestPrepareMonitorProxyV3QueryRejectsNonMonitorHost(t *testing.T) {
	query := signOpts{
		Host:    "cvm.tencentcloudapi.com",
		Service: "monitor",
		Version: "2018-07-24",
		Action:  "GetMonitorData",
		Method:  http.MethodPost,
		Uri:     "/",
		Headers: map[string]string{"content-type": "application/json", "host": "cvm.tencentcloudapi.com"},
	}

	if err := prepareMonitorProxyV3Query(&query, common.ApiOpts{}); err == nil {
		t.Fatal("expected non-monitor host to be rejected")
	}
}

func TestPrepareMonitorProxyV3QueryRejectsUnexpectedAction(t *testing.T) {
	query := signOpts{
		Host:    "monitor.tencentcloudapi.com",
		Service: "monitor",
		Version: "2018-07-24",
		Action:  "DescribeInstances",
		Method:  http.MethodPost,
		Uri:     "/",
		Headers: map[string]string{"content-type": "application/json", "host": "monitor.tencentcloudapi.com"},
	}

	if err := prepareMonitorProxyV3Query(&query, common.ApiOpts{}); err == nil {
		t.Fatal("expected unexpected action to be rejected")
	}
}

func TestPrepareMonitorProxyV3QueryRejectsNonRootUri(t *testing.T) {
	query := signOpts{
		Host:    "monitor.tencentcloudapi.com",
		Service: "monitor",
		Version: "2018-07-24",
		Action:  "GetMonitorData",
		Method:  http.MethodPost,
		Uri:     "/metadata",
		Headers: map[string]string{"content-type": "application/json", "host": "monitor.tencentcloudapi.com"},
	}

	if err := prepareMonitorProxyV3Query(&query, common.ApiOpts{}); err == nil {
		t.Fatal("expected non-root URI to be rejected")
	}
}

func TestPrepareMonitorProxyV3QueryUsesInternalMonitorHostForIntranet(t *testing.T) {
	query := signOpts{
		Host:    "monitor.tencentcloudapi.com",
		Service: "monitor",
		Version: "2018-07-24",
		Action:  "GetMonitorData",
		Method:  http.MethodPost,
		Uri:     "/",
		Headers: map[string]string{"content-type": "application/json", "host": "monitor.tencentcloudapi.com"},
	}

	if err := prepareMonitorProxyV3Query(&query, common.ApiOpts{Intranet: true}); err != nil {
		t.Fatalf("prepareMonitorProxyV3Query returned error: %v", err)
	}

	if query.Host != "monitor.internal.tencentcloudapi.com" {
		t.Fatalf("Host = %q, want monitor.internal.tencentcloudapi.com", query.Host)
	}
	if query.Headers["host"] != "monitor.internal.tencentcloudapi.com" {
		t.Fatalf("host header = %q, want monitor.internal.tencentcloudapi.com", query.Headers["host"])
	}
}
