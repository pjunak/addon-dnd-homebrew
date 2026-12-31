package homebrew

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

type creatureFixture struct {
	Valid   []json.RawMessage `json:"valid"`
	Invalid []struct {
		Name   string                     `json:"name"`
		Change map[string]json.RawMessage `json:"change"`
	} `json:"invalid"`
	Published json.RawMessage `json:"published"`
}

func loadCreatureFixture(t *testing.T) creatureFixture {
	t.Helper()
	body, err := os.ReadFile("../../tests/fixtures/creatures.json")
	if err != nil {
		t.Fatal(err)
	}
	var fixture creatureFixture
	if err := json.Unmarshal(body, &fixture); err != nil {
		t.Fatal(err)
	}
	return fixture
}

func TestCreatureDraftsMatchSharedFixture(t *testing.T) {
	fixture := loadCreatureFixture(t)
	for _, body := range fixture.Valid {
		if _, err := DecodeCreature(body); err != nil {
			t.Errorf("%s: %v", body[:40], err)
		}
	}
	for _, testCase := range fixture.Invalid {
		var draft map[string]json.RawMessage
		if err := json.Unmarshal(fixture.Valid[0], &draft); err != nil {
			t.Fatal(err)
		}
		for key, value := range testCase.Change {
			draft[key] = value
		}
		body, _ := json.Marshal(draft)
		if _, err := DecodeCreature(body); err == nil {
			t.Errorf("%s was accepted", testCase.Name)
		}
	}
}

func TestPublishedCreatureHoldsItsOwnStatBlocks(t *testing.T) {
	fixture := loadCreatureFixture(t)
	published, err := DecodePublishedCreature(fixture.Published)
	if err != nil {
		t.Fatal(err)
	}
	if published.ID != "hb.mire-lanterns" || published.Withdrawn || len(published.Records) != 2 {
		t.Fatalf("published creature = %+v", published)
	}
	body := string(fixture.Published)
	for name, changed := range map[string]string{
		"another creature's id":               strings.Replace(body, `"creatureId": "mire-lanterns"`, `"creatureId": "other"`, 1),
		"another creature's stat block":       strings.Replace(body, `"hb.mire-lanterns.elder"`, `"hb.other.elder"`, 1),
		"a repeated stat block":               strings.Replace(body, `"hb.mire-lanterns.elder"`, `"hb.mire-lanterns.mire-lantern"`, 1),
		"a withdrawn creature with its block": strings.Replace(body, `"withdrawn": false`, `"withdrawn": true`, 1),
	} {
		if changed == body {
			t.Fatalf("%s changed nothing", name)
		}
		if _, err := DecodePublishedCreature([]byte(changed)); err == nil {
			t.Errorf("%s was accepted", name)
		}
	}
	if _, err := DecodePublishedCreature([]byte(`{"id":"hb.gone","schemaVersion":1,"creatureId":"gone","withdrawn":true,"records":[]}`)); err != nil {
		t.Errorf("a withdrawn creature: %v", err)
	}
}
