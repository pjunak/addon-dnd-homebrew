package homebrew

import (
	"encoding/json"
	"errors"
	"fmt"
	"strings"
)

// A creature draft holds one or more complete stat blocks, as the SRD prints
// Goblins with a minion, a warrior and a boss. Publishing turns each block
// into one `monster` record in the Compendium's shape. Only creatures the DM
// shows to players are published, because players can read what is; the DM
// reads the others from the drafts. src/model.ts enforces the same rules.

const (
	CreaturesCollection          = "homebrew_creatures"
	PublishedCreaturesCollection = "homebrew_published_creatures"
	CreatureContract             = "homebrew-creature.schema.json"
	PublishedCreatureContract    = "published-creature.schema.json"
	CreatureRecordKind           = "monster"
)

type Creature struct {
	ID            string `json:"id"`
	Name          string `json:"name"`
	PlayerVisible bool   `json:"playerVisible"`
	Blocks        []struct {
		ID string `json:"id"`
	} `json:"blocks"`
}

// PublishedCreature is the served form of one creature. A creature hidden
// again or deleted is withdrawn and keeps no stat block.
type PublishedCreature struct {
	ID         string            `json:"id"`
	CreatureID string            `json:"creatureId"`
	Withdrawn  bool              `json:"withdrawn"`
	Records    []json.RawMessage `json:"records"`
}

// DecodeCreature checks a stored or imported creature draft against its
// contract and the rules a schema cannot state.
func DecodeCreature(body []byte) (Creature, error) {
	if err := ValidateContract(CreatureContract, body); err != nil {
		return Creature{}, fmt.Errorf("creature %s", err)
	}
	var creature Creature
	if err := json.Unmarshal(body, &creature); err != nil {
		return Creature{}, fmt.Errorf("creature is malformed: %w", err)
	}
	seen := map[string]bool{}
	for index, block := range creature.Blocks {
		if seen[block.ID] {
			return Creature{}, fmt.Errorf("creature %s: stat block %d repeats the id %s", creature.ID, index+1, block.ID)
		}
		seen[block.ID] = true
	}
	return creature, nil
}

// DecodePublishedCreature reads one served creature document: its records
// must pass the record schema the host checks responses against and belong
// to the creature.
func DecodePublishedCreature(body []byte) (PublishedCreature, error) {
	if err := ValidateContract(PublishedCreatureContract, body); err != nil {
		return PublishedCreature{}, fmt.Errorf("published creature %s", err)
	}
	var published PublishedCreature
	if err := json.Unmarshal(body, &published); err != nil {
		return PublishedCreature{}, fmt.Errorf("published creature is malformed: %w", err)
	}
	if published.ID != IDPrefix+published.CreatureID {
		return PublishedCreature{}, fmt.Errorf("published creature %q does not match its creature id", published.ID)
	}
	seen := map[string]bool{}
	for index, raw := range published.Records {
		var record struct {
			ID string `json:"id"`
		}
		if err := json.Unmarshal(raw, &record); err != nil {
			return PublishedCreature{}, errors.New("a published creature record is malformed")
		}
		if !strings.HasPrefix(record.ID, published.ID+".") || seen[record.ID] {
			return PublishedCreature{}, fmt.Errorf("published creature %s: record %d is not one of its stat blocks", published.ID, index+1)
		}
		seen[record.ID] = true
	}
	return published, nil
}
