// Package importer implements the codex.import-adapter for the
// dnd-homebrew format. Preview reads the stored drafts, normalizes the
// document and retains the exact guarded mutations behind a single-use token;
// commit submits only that reviewed plan. Imports write drafts: nothing reaches
// character sheets until the DM publishes.
//
// The same document can ride in a campaign bundle: the
// codex.campaign-bundle-contributor plans it identically, and the host reviews
// and commits those writes together with the bundle's campaign records.
package importer

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"sync"
	"time"

	"github.com/pjunak/addon-dnd-homebrew/internal/homebrew"
	"github.com/pjunak/addon-dnd-homebrew/internal/jsonexact"
	"github.com/pjunak/ttrpg-codex/sdk/go/workerrpc"
)

const (
	Contract        = "codex.import-adapter"
	ContractVersion = "2.0.0"
	MethodPrefix    = "service/" + Contract + "/"
	Format          = "dnd-homebrew"
	// A bundle's addonImports entry names this add-on and Format as its contributorId.
	ContributorContract = "codex.campaign-bundle-contributor"
	ContributorVersion  = "1.0.0"
	ContributorMethod   = "service/" + ContributorContract + "/preview"
	maximumPlans        = 128
	maximumWrites       = 256
	planLifetime        = 15 * time.Minute
)

type DataStore interface {
	Get(context.Context, *workerrpc.Meta, workerrpc.AddonDataReference, string) (workerrpc.AddonDataDocument, error)
	Query(context.Context, *workerrpc.Meta, workerrpc.AddonDataQuery) (workerrpc.AddonDataQueryResult, error)
	TransactGuarded(context.Context, *workerrpc.Meta, []workerrpc.AddonDataMutation, []workerrpc.AddonDataSetRevision) (workerrpc.AddonDataCommit, error)
}

type Handler struct {
	data  DataStore
	now   func() time.Time
	mu    sync.Mutex
	plans map[string]storedPlan
}

type storedPlan struct {
	expires   time.Time
	mutations []workerrpc.AddonDataMutation
	revisions []workerrpc.AddonDataSetRevision
	writes    int
	deletes   int
}

type stored struct {
	body     json.RawMessage
	revision int64
}

// drafts is the stored drafts of each kind with the revisions they were read at.
type drafts struct {
	sets        map[string]stored
	items       map[string]stored
	subclasses  map[string]stored
	feats       map[string]stored
	spells      map[string]stored
	species     map[string]stored
	backgrounds map[string]stored
	creatures   map[string]stored
	revisions   []workerrpc.AddonDataSetRevision
}

func noDrafts() drafts {
	return drafts{sets: map[string]stored{}, items: map[string]stored{}, subclasses: map[string]stored{}, feats: map[string]stored{}, spells: map[string]stored{}, species: map[string]stored{}, backgrounds: map[string]stored{}, creatures: map[string]stored{}}
}

// draftKind is what normalize needs to know about one kind of draft: the
// defaults of a new draft and the optional object fields `{}` clears; a
// cleared field takes its partner with it.
type draftKind struct {
	defaults map[string]json.RawMessage
	optional []string
	partner  map[string]string
	item     bool
}

var (
	setKind = draftKind{
		defaults: map[string]json.RawMessage{"description": json.RawMessage(`""`), "curse": json.RawMessage(`""`), "attunement": json.RawMessage(`false`), "bodyPlacements": json.RawMessage(`[]`), "tags": json.RawMessage(`[]`), "namePrefix": json.RawMessage(`""`), "playerVisible": json.RawMessage(`false`)},
		optional: []string{"condition"},
	}
	itemKind = draftKind{
		defaults: map[string]json.RawMessage{"setId": json.RawMessage(`""`), "text": json.RawMessage(`""`), "overrides": json.RawMessage(`{}`), "tags": json.RawMessage(`[]`), "characterEffects": json.RawMessage(`[]`), "playerVisible": json.RawMessage(`false`), "retired": json.RawMessage(`false`)},
		optional: []string{"grants", "attunementPrerequisites", "container", "baseItem", "spellcastingFocus"},
		item:     true,
	}
	subclassKind = draftKind{
		defaults: map[string]json.RawMessage{"text": json.RawMessage(`""`), "excerpt": json.RawMessage(`""`), "spells": json.RawMessage(`[]`), "classResources": json.RawMessage(`[]`), "tableColumns": json.RawMessage(`[]`), "features": json.RawMessage(`[]`)},
		optional: []string{"grants", "spellcasting"},
		partner:  map[string]string{"spellcasting": "progression"},
	}
	featKind = draftKind{
		defaults: map[string]json.RawMessage{"prerequisites": json.RawMessage(`{}`), "repeatable": json.RawMessage(`false`), "text": json.RawMessage(`""`), "excerpt": json.RawMessage(`""`)},
		optional: []string{"grants"},
	}
	spellKind = draftKind{
		defaults: map[string]json.RawMessage{"classes": json.RawMessage(`[]`), "ritual": json.RawMessage(`false`), "concentration": json.RawMessage(`false`), "material": json.RawMessage(`""`), "text": json.RawMessage(`""`)},
	}
	speciesKind = draftKind{
		defaults: map[string]json.RawMessage{"creatureType": json.RawMessage(`"Humanoid"`), "sizes": json.RawMessage(`["Medium"]`), "speed": json.RawMessage(`30`), "speeds": json.RawMessage(`{}`), "darkvision": json.RawMessage(`0`), "resistances": json.RawMessage(`[]`), "traits": json.RawMessage(`[]`), "lineages": json.RawMessage(`[]`), "text": json.RawMessage(`""`)},
		optional: []string{"grants"},
	}
	backgroundKind = draftKind{
		defaults: map[string]json.RawMessage{"originFeat": json.RawMessage(`""`), "skillProficiencies": json.RawMessage(`[]`), "tools": json.RawMessage(`[]`), "toolPicks": json.RawMessage(`1`), "equipment": json.RawMessage(`""`), "text": json.RawMessage(`""`)},
		optional: []string{"grants", "originFeatChoices"},
	}
	creatureKind = draftKind{
		defaults: map[string]json.RawMessage{"playerVisible": json.RawMessage(`false`)},
	}
)

type document struct {
	Format        string            `json:"format"`
	SchemaVersion int               `json:"schemaVersion"`
	GeneratedAt   *int64            `json:"generatedAt,omitempty"`
	Mode          string            `json:"mode,omitempty"`
	Sets          []json.RawMessage `json:"sets"`
	Items         []json.RawMessage `json:"items"`
	Subclasses    []json.RawMessage `json:"subclasses,omitempty"`
	Feats         []json.RawMessage `json:"feats,omitempty"`
	Spells        []json.RawMessage `json:"spells,omitempty"`
	Species       []json.RawMessage `json:"species,omitempty"`
	Backgrounds   []json.RawMessage `json:"backgrounds,omitempty"`
	Creatures     []json.RawMessage `json:"creatures,omitempty"`
}

type summary struct {
	Creates int `json:"creates"`
	Updates int `json:"updates"`
	Skips   int `json:"skips"`
	Deletes int `json:"deletes"`
}

type change struct {
	Collection string `json:"collection"`
	ID         string `json:"id"`
	Operation  string `json:"operation"`
	Label      string `json:"label"`
}

func New(data DataStore) (*Handler, error) {
	if data == nil {
		return nil, errors.New("add-on data client is required")
	}
	return &Handler{data: data, now: time.Now, plans: make(map[string]storedPlan)}, nil
}

func (handler *Handler) HandleRPC(ctx context.Context, request workerrpc.Request) (any, error) {
	if request.Meta == nil || request.Meta.Actor == nil || request.Meta.Actor.Role != "dm" {
		return nil, workerrpc.NewRPCError(workerrpc.JSONRPCApplication, workerrpc.KindUnauthorized, "Homebrew imports require a DM session.", false, nil)
	}
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	switch request.Method {
	case MethodPrefix + "describe":
		if err := decodeEmpty(request.Params); err != nil {
			return nil, invalid("import adapter description request is invalid", nil)
		}
		return map[string]any{
			"contractVersion": "import-adapter-description.v1", "id": "dnd-homebrew",
			// Homebrew's catalog keys texts by their English wording.
			"label": adapterLabel, "labelKey": adapterLabel,
			"description": adapterDescription, "descriptionKey": adapterDescription,
			"formats": []string{Format},
		}, nil
	case MethodPrefix + "preview":
		var input struct {
			ContractVersion string          `json:"contractVersion"`
			Format          string          `json:"format"`
			Document        json.RawMessage `json:"document"`
		}
		if jsonexact.Decode(request.Params, &input) != nil || input.ContractVersion != "import-preview.v1" || input.Format != Format {
			return nil, invalid("homebrew preview request is invalid", nil)
		}
		return handler.preview(ctx, request.Meta, input.Document)
	case MethodPrefix + "commit":
		var input struct {
			ContractVersion string `json:"contractVersion"`
			Token           string `json:"token"`
		}
		if jsonexact.Decode(request.Params, &input) != nil || input.ContractVersion != "import-commit.v1" || input.Token == "" {
			return nil, invalid("homebrew commit request is invalid", nil)
		}
		if request.Meta.IdempotencyKey == "" {
			return nil, invalid("homebrew commit requires an idempotency key", nil)
		}
		return handler.commit(ctx, request.Meta, input.Token)
	case ContributorMethod:
		var input struct {
			ContractVersion string          `json:"contractVersion"`
			ContributorID   string          `json:"contributorId"`
			Document        json.RawMessage `json:"document"`
		}
		if jsonexact.Decode(request.Params, &input) != nil || input.ContractVersion != "campaign-contribution.v1" || input.ContributorID != Format {
			return nil, invalid("homebrew bundle contribution request is invalid", nil)
		}
		return handler.contribute(ctx, request.Meta, input.Document)
	default:
		return nil, workerrpc.NewRPCError(workerrpc.JSONRPCMethodNotFound, workerrpc.KindNotFound, "Import adapter method not found.", false, nil)
	}
}

// importPlan is a reviewed import: the summary shown to the DM and the exact
// mutations a commit submits.
type importPlan struct {
	Mode     string
	Summary  summary
	Changes  []change
	Warnings []string
	// WarningTexts are Warnings with their catalog keys, in the same order.
	WarningTexts []workerrpc.LocalizedText
	Mutations    []workerrpc.AddonDataMutation
}

const (
	adapterLabel       = "D&D homebrew"
	adapterDescription = "Custom item sets, items, subclasses, feats, spells, species, backgrounds and creatures as drafts; publish them from Homebrew to put them into play."
)

// warn adds a warning keyed by its English wording in Homebrew's catalog.
func (plan *importPlan) warn(text string) {
	plan.Warnings = append(plan.Warnings, text)
	plan.WarningTexts = append(plan.WarningTexts, workerrpc.Localized(text, text, nil))
}

// keyedProblem is a document problem in Homebrew's wording, keyed in its catalog.
type keyedProblem struct{ text workerrpc.LocalizedText }

func (problem keyedProblem) Error() string { return problem.text.Text }

// drafts changed under a preview; the DM previews again.
func changedDrafts(text string) error {
	return invalid(text, workerrpc.IssueDetails(workerrpc.Localized(text, text, nil)))
}

func (handler *Handler) preview(ctx context.Context, meta *workerrpc.Meta, body json.RawMessage) (any, error) {
	plan, current, err := handler.plan(ctx, meta, body)
	if err != nil {
		return nil, err
	}
	token, err := handler.storePlan(storedPlan{mutations: plan.Mutations, revisions: current.revisions, writes: plan.Summary.Creates + plan.Summary.Updates, deletes: plan.Summary.Deletes})
	if err != nil {
		return nil, unavailable("could not retain the reviewed import plan")
	}
	return map[string]any{"contractVersion": "import-preview-result.v1", "token": token, "format": Format, "mode": plan.Mode, "summary": plan.Summary, "warnings": plan.Warnings, "warningTexts": plan.WarningTexts, "changes": plan.Changes}, nil
}

// contribute plans a bundle's homebrew document like a preview. The host
// retains the writes and commits them with the bundle, so no token is kept here.
func (handler *Handler) contribute(ctx context.Context, meta *workerrpc.Meta, body json.RawMessage) (any, error) {
	plan, current, err := handler.plan(ctx, meta, body)
	if err != nil {
		return nil, err
	}
	mutations := make([]map[string]any, 0, len(plan.Mutations))
	for _, mutation := range plan.Mutations {
		entry := map[string]any{"operation": mutation.Operation, "collection": mutation.Reference.DataID, "key": mutation.Key, "expectedRevision": mutation.ExpectedRevision}
		if mutation.Operation == "put" {
			entry["value"] = mutation.Value
		}
		mutations = append(mutations, entry)
	}
	return map[string]any{"contractVersion": "campaign-contribution-plan.v1", "expectedDataSets": current.revisions, "mutations": mutations}, nil
}

// plan reads the stored drafts and plans the document against them.
func (handler *Handler) plan(ctx context.Context, meta *workerrpc.Meta, body json.RawMessage) (importPlan, drafts, error) {
	current, err := handler.read(ctx, meta)
	if err != nil {
		return importPlan{}, drafts{}, err
	}
	plan, err := buildPlan(body, current, handler.now().UnixMilli())
	var problem keyedProblem
	if errors.As(err, &problem) {
		return importPlan{}, drafts{}, invalid("homebrew import document is invalid", workerrpc.IssueDetails(problem.text))
	}
	if err != nil {
		return importPlan{}, drafts{}, invalid("homebrew import document is invalid", map[string]any{"issue": err.Error()})
	}
	if err := handler.resolveTombstones(ctx, meta, plan.Mutations); err != nil {
		return importPlan{}, drafts{}, err
	}
	return plan, current, nil
}

// buildPlan normalizes an import document against the stored drafts. A field
// an entry omits keeps its stored value, or takes its default for a new draft,
// so re-importing a card pack never resets the DM's visibility choices.
func buildPlan(body json.RawMessage, current drafts, now int64) (importPlan, error) {
	storedSets, storedItems := current.sets, current.items
	doc, err := decodeDocument(body)
	if err != nil {
		return importPlan{}, err
	}
	plan := importPlan{Mode: doc.Mode, Changes: []change{}, Warnings: []string{}, WarningTexts: []workerrpc.LocalizedText{}, Mutations: []workerrpc.AddonDataMutation{}}
	finalSets := make(map[string]bool)
	if doc.Mode == "merge" {
		for id := range storedSets {
			finalSets[id] = true
		}
	}
	seen := make(map[string]bool)
	for index, raw := range doc.Sets {
		existing, exists := storedSets[idOf(raw)]
		normalized, err := normalize(raw, existing.body, exists, setKind, now)
		if err != nil {
			return importPlan{}, fmt.Errorf("sets[%d]: %w", index, err)
		}
		set, err := homebrew.DecodeSet(normalized)
		if err != nil {
			return importPlan{}, fmt.Errorf("sets[%d]: %w", index, err)
		}
		if seen["set:"+set.ID] {
			return importPlan{}, fmt.Errorf("sets[%d]: set %s appears twice", index, set.ID)
		}
		seen["set:"+set.ID] = true
		finalSets[set.ID] = true
		plan.add(homebrew.SetsCollection, set.ID, set.Name, normalized, existing, exists)
	}
	finalItems := make(map[string]homebrew.Item)
	if doc.Mode == "merge" {
		for id, item := range storedItems {
			decoded, err := homebrew.DecodeItem(item.body)
			if err != nil {
				return importPlan{}, fmt.Errorf("stored item %s is invalid: %w", id, err)
			}
			finalItems[id] = decoded
		}
	}
	for index, raw := range doc.Items {
		existing, exists := storedItems[idOf(raw)]
		normalized, err := normalize(raw, existing.body, exists, itemKind, now)
		if err != nil {
			return importPlan{}, fmt.Errorf("items[%d]: %w", index, err)
		}
		item, err := homebrew.DecodeItem(normalized)
		if err != nil {
			return importPlan{}, fmt.Errorf("items[%d]: %w", index, err)
		}
		if seen["item:"+item.ID] {
			return importPlan{}, fmt.Errorf("items[%d]: item %s appears twice", index, item.ID)
		}
		seen["item:"+item.ID] = true
		finalItems[item.ID] = item
		plan.add(homebrew.ItemsCollection, item.ID, item.Name, normalized, existing, exists)
	}
	itemIDs := make([]string, 0, len(finalItems))
	for id := range finalItems {
		itemIDs = append(itemIDs, id)
	}
	sort.Strings(itemIDs)
	for _, id := range itemIDs {
		if item := finalItems[id]; item.SetID != "" && !finalSets[item.SetID] {
			return importPlan{}, fmt.Errorf("item %s belongs to set %s, which the import neither contains nor keeps", id, item.SetID)
		}
	}
	for index, raw := range doc.Subclasses {
		existing, exists := current.subclasses[idOf(raw)]
		normalized, err := normalize(raw, existing.body, exists, subclassKind, now)
		if err != nil {
			return importPlan{}, fmt.Errorf("subclasses[%d]: %w", index, err)
		}
		subclass, err := homebrew.DecodeSubclass(normalized)
		if err != nil {
			return importPlan{}, fmt.Errorf("subclasses[%d]: %w", index, err)
		}
		if seen["subclass:"+subclass.ID] {
			return importPlan{}, fmt.Errorf("subclasses[%d]: subclass %s appears twice", index, subclass.ID)
		}
		seen["subclass:"+subclass.ID] = true
		plan.add(homebrew.SubclassesCollection, subclass.ID, subclass.Name, normalized, existing, exists)
	}
	for index, raw := range doc.Feats {
		existing, exists := current.feats[idOf(raw)]
		normalized, err := normalize(raw, existing.body, exists, featKind, now)
		if err != nil {
			return importPlan{}, fmt.Errorf("feats[%d]: %w", index, err)
		}
		feat, err := homebrew.DecodeFeat(normalized)
		if err != nil {
			return importPlan{}, fmt.Errorf("feats[%d]: %w", index, err)
		}
		if seen["feat:"+feat.ID] {
			return importPlan{}, fmt.Errorf("feats[%d]: feat %s appears twice", index, feat.ID)
		}
		seen["feat:"+feat.ID] = true
		plan.add(homebrew.FeatsCollection, feat.ID, feat.Name, normalized, existing, exists)
	}
	for index, raw := range doc.Spells {
		existing, exists := current.spells[idOf(raw)]
		normalized, err := normalize(raw, existing.body, exists, spellKind, now)
		if err != nil {
			return importPlan{}, fmt.Errorf("spells[%d]: %w", index, err)
		}
		spell, err := homebrew.DecodeSpell(normalized)
		if err != nil {
			return importPlan{}, fmt.Errorf("spells[%d]: %w", index, err)
		}
		if seen["spell:"+spell.ID] {
			return importPlan{}, fmt.Errorf("spells[%d]: spell %s appears twice", index, spell.ID)
		}
		seen["spell:"+spell.ID] = true
		plan.add(homebrew.SpellsCollection, spell.ID, spell.Name, normalized, existing, exists)
	}
	for index, raw := range doc.Species {
		existing, exists := current.species[idOf(raw)]
		normalized, err := normalize(raw, existing.body, exists, speciesKind, now)
		if err != nil {
			return importPlan{}, fmt.Errorf("species[%d]: %w", index, err)
		}
		species, err := homebrew.DecodeSpecies(normalized)
		if err != nil {
			return importPlan{}, fmt.Errorf("species[%d]: %w", index, err)
		}
		if seen["species:"+species.ID] {
			return importPlan{}, fmt.Errorf("species[%d]: species %s appears twice", index, species.ID)
		}
		seen["species:"+species.ID] = true
		plan.add(homebrew.SpeciesCollection, species.ID, species.Name, normalized, existing, exists)
	}
	for index, raw := range doc.Backgrounds {
		existing, exists := current.backgrounds[idOf(raw)]
		normalized, err := normalize(raw, existing.body, exists, backgroundKind, now)
		if err != nil {
			return importPlan{}, fmt.Errorf("backgrounds[%d]: %w", index, err)
		}
		background, err := homebrew.DecodeBackground(normalized)
		if err != nil {
			return importPlan{}, fmt.Errorf("backgrounds[%d]: %w", index, err)
		}
		if seen["background:"+background.ID] {
			return importPlan{}, fmt.Errorf("backgrounds[%d]: background %s appears twice", index, background.ID)
		}
		seen["background:"+background.ID] = true
		plan.add(homebrew.BackgroundsCollection, background.ID, background.Name, normalized, existing, exists)
	}
	for index, raw := range doc.Creatures {
		existing, exists := current.creatures[idOf(raw)]
		normalized, err := normalize(raw, existing.body, exists, creatureKind, now)
		if err != nil {
			return importPlan{}, fmt.Errorf("creatures[%d]: %w", index, err)
		}
		creature, err := homebrew.DecodeCreature(normalized)
		if err != nil {
			return importPlan{}, fmt.Errorf("creatures[%d]: %w", index, err)
		}
		if seen["creature:"+creature.ID] {
			return importPlan{}, fmt.Errorf("creatures[%d]: creature %s appears twice", index, creature.ID)
		}
		seen["creature:"+creature.ID] = true
		plan.add(homebrew.CreaturesCollection, creature.ID, creature.Name, normalized, existing, exists)
	}
	if doc.Mode == "replace" {
		plan.deleteMissing(homebrew.SetsCollection, storedSets, seen, "set:")
		plan.deleteMissing(homebrew.ItemsCollection, storedItems, seen, "item:")
		plan.deleteMissing(homebrew.SubclassesCollection, current.subclasses, seen, "subclass:")
		plan.deleteMissing(homebrew.FeatsCollection, current.feats, seen, "feat:")
		plan.deleteMissing(homebrew.SpellsCollection, current.spells, seen, "spell:")
		plan.deleteMissing(homebrew.SpeciesCollection, current.species, seen, "species:")
		plan.deleteMissing(homebrew.BackgroundsCollection, current.backgrounds, seen, "background:")
		plan.deleteMissing(homebrew.CreaturesCollection, current.creatures, seen, "creature:")
		if plan.Summary.Deletes > 0 {
			plan.warn("Replacing removes drafts that are not in this file. Their published records stay in play until the next publish, which removes them and blocks characters that still hold them.")
		}
	}
	if len(plan.Mutations) > maximumWrites {
		template := "the import changes {count} drafts; split it into files of at most {limit} changes"
		return importPlan{}, keyedProblem{workerrpc.Localized(template, fmt.Sprintf("the import changes %d drafts; split it into files of at most %d changes", len(plan.Mutations), maximumWrites), map[string]any{"count": len(plan.Mutations), "limit": maximumWrites})}
	}
	if plan.Summary.Creates+plan.Summary.Updates > 0 {
		plan.warn("Imports write drafts. Publish them from Homebrew to put them into play.")
	}
	// Sets, their items, subclasses, feats, spells, species, backgrounds, then creatures; each by id.
	sort.Slice(plan.Changes, func(i, j int) bool {
		left, right := collectionOrder[plan.Changes[i].Collection], collectionOrder[plan.Changes[j].Collection]
		if left != right {
			return left < right
		}
		return plan.Changes[i].ID < plan.Changes[j].ID
	})
	return plan, nil
}

// Report is what a preview would show for a document: the mode, counts,
// warnings and every change, without the mutations behind them.
type Report struct {
	Mode     string   `json:"mode"`
	Summary  summary  `json:"summary"`
	Warnings []string `json:"warnings"`
	Changes  []change `json:"changes"`
}

// Check plans an import offline with the same rules as preview. current is an
// Export of the drafts the import will meet (the page's Export file), or nil
// for an empty campaign. Tombstones of deleted drafts are not known offline;
// the worker resolves them at preview.
func Check(document, current []byte, now int64) (Report, error) {
	drafts := noDrafts()
	if current != nil {
		export, err := decodeDocument(current)
		if err != nil {
			return Report{}, fmt.Errorf("the current export: %w", err)
		}
		for _, list := range []struct {
			raw    []json.RawMessage
			target map[string]stored
			label  string
		}{{export.Sets, drafts.sets, "sets"}, {export.Items, drafts.items, "items"}, {export.Subclasses, drafts.subclasses, "subclasses"}, {export.Feats, drafts.feats, "feats"}, {export.Spells, drafts.spells, "spells"}, {export.Species, drafts.species, "species"}, {export.Backgrounds, drafts.backgrounds, "backgrounds"}, {export.Creatures, drafts.creatures, "creatures"}} {
			for index, raw := range list.raw {
				id := idOf(raw)
				if id == "" {
					return Report{}, fmt.Errorf("the current export: %s[%d] has no id", list.label, index)
				}
				list.target[id] = stored{body: raw, revision: 1}
			}
		}
	}
	plan, err := buildPlan(document, drafts, now)
	if err != nil {
		return Report{}, err
	}
	return Report{Mode: plan.Mode, Summary: plan.Summary, Warnings: plan.Warnings, Changes: plan.Changes}, nil
}

var collectionOrder = map[string]int{homebrew.SetsCollection: 0, homebrew.ItemsCollection: 1, homebrew.SubclassesCollection: 2, homebrew.FeatsCollection: 3, homebrew.SpellsCollection: 4, homebrew.SpeciesCollection: 5, homebrew.BackgroundsCollection: 6, homebrew.CreaturesCollection: 7}

func (plan *importPlan) add(collection, id, name string, normalized json.RawMessage, existing stored, exists bool) {
	if exists && equivalent(existing.body, normalized) {
		plan.Summary.Skips++
		return
	}
	operation, revision := "create", int64(0)
	if exists {
		operation, revision = "update", existing.revision
		plan.Summary.Updates++
	} else {
		plan.Summary.Creates++
	}
	plan.Mutations = append(plan.Mutations, workerrpc.AddonDataMutation{Operation: "put", Reference: reference(collection), Key: id, ExpectedRevision: revision, Value: normalized})
	plan.Changes = append(plan.Changes, change{collection, id, operation, name})
}

func (plan *importPlan) deleteMissing(collection string, documents map[string]stored, seen map[string]bool, prefix string) {
	ids := make([]string, 0, len(documents))
	for id := range documents {
		if !seen[prefix+id] {
			ids = append(ids, id)
		}
	}
	sort.Strings(ids)
	for _, id := range ids {
		var named struct {
			Name string `json:"name"`
		}
		_ = json.Unmarshal(documents[id].body, &named)
		plan.Mutations = append(plan.Mutations, workerrpc.AddonDataMutation{Operation: "delete", Reference: reference(collection), Key: id, ExpectedRevision: documents[id].revision})
		plan.Changes = append(plan.Changes, change{collection, id, "delete", firstNonEmpty(named.Name, id)})
		plan.Summary.Deletes++
	}
}

func decodeDocument(body json.RawMessage) (document, error) {
	var doc document
	if err := jsonexact.Decode(body, &doc); err != nil {
		return document{}, fmt.Errorf("the document must be one JSON object with format, schemaVersion, sets and items: %w", err)
	}
	var raw map[string]json.RawMessage
	_ = json.Unmarshal(body, &raw)
	for _, field := range []string{"format", "schemaVersion", "sets", "items"} {
		if _, exists := raw[field]; !exists {
			return document{}, fmt.Errorf("missing document field %q", field)
		}
	}
	if doc.Format != Format || doc.SchemaVersion != homebrew.SchemaVersion {
		return document{}, fmt.Errorf(`format must be %q with schemaVersion 1`, Format)
	}
	if doc.Mode == "" {
		doc.Mode = "merge"
	}
	if doc.Mode != "merge" && doc.Mode != "replace" {
		return document{}, errors.New("mode must be merge or replace")
	}
	if len(doc.Sets)+len(doc.Items)+len(doc.Subclasses)+len(doc.Feats)+len(doc.Spells)+len(doc.Species)+len(doc.Backgrounds)+len(doc.Creatures) > 2000 {
		return document{}, errors.New("an import holds at most 2000 entries")
	}
	return doc, nil
}

// normalize overlays an entry's fields on the stored draft (or the defaults)
// and stamps schemaVersion and updatedAt.
func normalize(raw, existing json.RawMessage, exists bool, kind draftKind, now int64) (json.RawMessage, error) {
	var entry map[string]json.RawMessage
	if jsonexact.Decode(raw, &entry) != nil {
		return nil, errors.New("entry must be a JSON object")
	}
	if version, present := entry["schemaVersion"]; present && string(version) != "1" {
		return nil, errors.New("schemaVersion must be 1")
	}
	fields := make(map[string]json.RawMessage)
	if exists {
		if err := json.Unmarshal(existing, &fields); err != nil {
			return nil, errors.New("the stored draft is unreadable")
		}
	} else {
		for key, value := range kind.defaults {
			fields[key] = value
		}
	}
	for key, value := range entry {
		fields[key] = value
	}
	// An empty object clears an optional field, as [] clears a list.
	for _, field := range kind.optional {
		var cleared map[string]json.RawMessage
		if value, present := entry[field]; present && json.Unmarshal(value, &cleared) == nil && cleared != nil && len(cleared) == 0 {
			delete(fields, field)
			delete(fields, kind.partner[field])
		}
	}
	if _, present := entry["characterMechanics"]; !present && kind.item {
		mechanics := `"narrative"`
		var effects []json.RawMessage
		var base struct {
			Bonus       json.RawMessage `json:"bonus"`
			Changes     json.RawMessage `json:"changes"`
			ExtraDamage json.RawMessage `json:"extraDamage"`
		}
		_, hasGrants := fields["grants"]
		_, hasFocus := fields["spellcastingFocus"]
		hasGear := json.Unmarshal(fields["baseItem"], &base) == nil && (base.Bonus != nil || base.Changes != nil || base.ExtraDamage != nil)
		if json.Unmarshal(fields["characterEffects"], &effects) == nil && len(effects) > 0 || hasGrants || hasGear || hasFocus {
			mechanics = `"complete"`
		}
		fields["characterMechanics"] = json.RawMessage(mechanics)
	}
	fields["schemaVersion"] = json.RawMessage(`1`)
	fields["updatedAt"] = json.RawMessage(fmt.Sprintf("%d", now))
	return json.Marshal(fields)
}

func idOf(raw json.RawMessage) string {
	var entry struct {
		ID string `json:"id"`
	}
	_ = json.Unmarshal(raw, &entry)
	return entry.ID
}

// resolveTombstones makes a create expect the revision a deleted draft left
// behind; revisions never restart, so recreating at zero would conflict.
func (handler *Handler) resolveTombstones(ctx context.Context, meta *workerrpc.Meta, mutations []workerrpc.AddonDataMutation) error {
	for index, mutation := range mutations {
		if mutation.Operation != "put" || mutation.ExpectedRevision != 0 {
			continue
		}
		_, err := handler.data.Get(ctx, meta, mutation.Reference, mutation.Key)
		if err == nil {
			return changedDrafts("homebrew drafts changed while previewing; preview again")
		}
		if revision, deleted := workerrpc.DeletedRevision(err); deleted {
			mutations[index].ExpectedRevision = revision
			continue
		}
		var failure *workerrpc.RPCError
		if !errors.As(err, &failure) || failure.Data == nil || failure.Data.Kind != workerrpc.KindNotFound {
			return err
		}
	}
	return nil
}

func (handler *Handler) commit(ctx context.Context, meta *workerrpc.Meta, token string) (any, error) {
	handler.mu.Lock()
	handler.purgeExpiredLocked()
	plan, exists := handler.plans[token]
	if exists {
		delete(handler.plans, token)
	}
	handler.mu.Unlock()
	if !exists {
		return nil, workerrpc.NewRPCError(workerrpc.JSONRPCApplication, workerrpc.KindNotFound, "The reviewed import plan is missing or expired.", false, nil)
	}
	if len(plan.mutations) > 0 {
		if _, err := handler.data.TransactGuarded(ctx, meta, plan.mutations, plan.revisions); err != nil {
			return nil, err
		}
	}
	return map[string]any{"contractVersion": "import-commit-result.v1", "committed": true, "writes": plan.writes, "deletes": plan.deletes}, nil
}

func (handler *Handler) read(ctx context.Context, meta *workerrpc.Meta) (drafts, error) {
	current := noDrafts()
	for _, source := range []struct {
		collection string
		target     map[string]stored
	}{{homebrew.SetsCollection, current.sets}, {homebrew.ItemsCollection, current.items}, {homebrew.SubclassesCollection, current.subclasses}, {homebrew.FeatsCollection, current.feats}, {homebrew.SpellsCollection, current.spells}, {homebrew.SpeciesCollection, current.species}, {homebrew.BackgroundsCollection, current.backgrounds}, {homebrew.CreaturesCollection, current.creatures}} {
		collection, target := source.collection, source.target
		cursor := ""
		var revision *int64
		for {
			page, err := handler.data.Query(ctx, meta, workerrpc.AddonDataQuery{Reference: reference(collection), Cursor: cursor, Limit: 200, IncludeDataRevision: true, ExpectedDataRevision: revision})
			if err != nil {
				return drafts{}, err
			}
			if page.DataRevision == nil || revision != nil && *revision != *page.DataRevision {
				return drafts{}, changedDrafts("homebrew drafts changed while reading; preview again")
			}
			revision = page.DataRevision
			for _, document := range page.Documents {
				target[document.Key] = stored{body: document.Value, revision: document.Revision}
			}
			if page.NextCursor == "" {
				break
			}
			cursor = page.NextCursor
		}
		current.revisions = append(current.revisions, workerrpc.AddonDataSetRevision{Kind: workerrpc.AddonDataCollection, DataID: collection, Revision: *revision})
	}
	return current, nil
}

func equivalent(left, right json.RawMessage) bool {
	var a, b map[string]any
	if json.Unmarshal(left, &a) != nil || json.Unmarshal(right, &b) != nil {
		return false
	}
	delete(a, "updatedAt")
	delete(b, "updatedAt")
	leftBody, _ := json.Marshal(a)
	rightBody, _ := json.Marshal(b)
	return bytes.Equal(leftBody, rightBody)
}

func (handler *Handler) storePlan(plan storedPlan) (string, error) {
	tokenBytes := make([]byte, 24)
	if _, err := rand.Read(tokenBytes); err != nil {
		return "", err
	}
	token := base64.RawURLEncoding.EncodeToString(tokenBytes)
	handler.mu.Lock()
	defer handler.mu.Unlock()
	handler.purgeExpiredLocked()
	if len(handler.plans) >= maximumPlans {
		return "", errors.New("too many pending plans")
	}
	plan.expires = handler.now().Add(planLifetime)
	handler.plans[token] = plan
	return token, nil
}

func (handler *Handler) purgeExpiredLocked() {
	now := handler.now()
	for token, plan := range handler.plans {
		if !plan.expires.After(now) {
			delete(handler.plans, token)
		}
	}
}

func reference(collection string) workerrpc.AddonDataReference {
	return workerrpc.AddonDataReference{Kind: workerrpc.AddonDataCollection, DataID: collection}
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}
	return ""
}

func invalid(message string, details any) error {
	return workerrpc.NewRPCError(workerrpc.JSONRPCInvalidParams, workerrpc.KindValidationFailed, message, false, details)
}

func unavailable(message string) error {
	return workerrpc.NewRPCError(workerrpc.JSONRPCApplication, workerrpc.KindUnavailable, message, true, nil)
}

func decodeEmpty(body json.RawMessage) error {
	var value map[string]json.RawMessage
	if jsonexact.Decode(body, &value) != nil || len(value) != 0 {
		return errors.New("expected empty object")
	}
	return nil
}
