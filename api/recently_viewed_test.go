package api_test

import (
	"net/http"
	"slices"
	"testing"
)

const history = "/recently-viewed"

func (c apiClient) record(t *testing.T, ad advertisement) {
	t.Helper()
	c.postJSON(t, history, map[string]string{"advertisement_id": ad.ID}, http.StatusNoContent, nil)
}

func (c apiClient) expectHistory(t *testing.T, want ...advertisement) {
	t.Helper()
	var response struct{ Items []advertisement }
	c.call(t, "GET", history, "", nil, http.StatusOK, &response)
	if response.Items == nil {
		t.Fatal("expected items to be a JSON array")
	}
	if !slices.Equal(response.Items, want) {
		t.Fatalf("GET %s\n got: %v\nwant: %v", history, response.Items, want)
	}
}

func TestLastFiveViews(t *testing.T) {
	owner, viewer := publisher(t), newViewer(t)
	viewer.expectHistory(t)
	var newest []advertisement
	for i := 0; i < 6; i++ {
		ad := owner.publish(t)
		viewer.record(t, ad)
		newest = append([]advertisement{ad}, newest...)
		viewer.expectHistory(t, newest[:min(len(newest), 5)]...)
	}
}

func TestRepeatedViewMovesToFront(t *testing.T) {
	owner, viewer := publisher(t), newViewer(t)
	a, b := owner.publish(t), owner.publish(t)
	viewer.record(t, a)
	viewer.record(t, b)
	viewer.expectHistory(t, b, a)
	viewer.record(t, a)
	viewer.expectHistory(t, a, b)
}

func TestDeletedAdIsOmitted(t *testing.T) {
	owner, viewer := publisher(t), newViewer(t)
	kept := owner.publish(t)
	viewer.record(t, kept)
	viewer.expectHistory(t, kept)
	// The nested fixture deletes its advertisement before the final GET.
	if t.Run("view_then_delete", func(t *testing.T) {
		temporary := owner.publish(t)
		viewer.record(t, temporary)
		viewer.expectHistory(t, temporary, kept)
	}) {
		viewer.expectHistory(t, kept)
	}
}

func TestClearHistory(t *testing.T) {
	owner, viewer := publisher(t), newViewer(t)
	first, second := owner.publish(t), owner.publish(t)
	viewer.record(t, first)
	viewer.record(t, second)
	viewer.expectHistory(t, second, first)

	other := newViewer(t)
	other.record(t, first)
	other.expectHistory(t, first)
	viewer.call(t, "DELETE", history, "", nil, http.StatusNoContent, nil)
	viewer.expectHistory(t)
	other.expectHistory(t, first)
}
