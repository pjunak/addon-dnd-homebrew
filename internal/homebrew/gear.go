package homebrew

import (
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"slices"
)

// A magic weapon or armor names its base: the Engine's baseItem
// (internal/rules/magic_gear.go) with Homebrew's stricter limits. src/model.ts
// enforces the same rules.

const (
	MaxBaseIDs = 20
	MaxBonus   = 5
	MaxFeet    = 1000

	maxExtraDamage = 10
)

var (
	BaseItemKinds    = []string{"weapon", "armor"}
	WeaponCategories = []string{"simple", "martial"}
	WeaponRanges     = []string{"melee", "ranged"}
	ArmorTypes       = []string{"light", "medium", "heavy", "shield"}
)

// BaseItem is the weapon or armor a magic item is: fixed base record ids, or
// filters over every record of its kind, and a bonus. A weapon may also differ
// from its base and add damage to its hits.
type BaseItem struct {
	Kind        string         `json:"kind"`
	IDs         []string       `json:"ids,omitempty"`
	Categories  []string       `json:"categories,omitempty"`
	Ranges      []string       `json:"ranges,omitempty"`
	Properties  []string       `json:"properties,omitempty"`
	ArmorTypes  []string       `json:"armorTypes,omitempty"`
	Except      []string       `json:"except,omitempty"`
	Bonus       *Bonus         `json:"bonus,omitempty"`
	Changes     *WeaponChanges `json:"changes,omitempty"`
	ExtraDamage []ExtraDamage  `json:"extraDamage,omitempty"`
}

// WeaponChanges are what a magic weapon has instead of, or beside, its base's
// fields.
type WeaponChanges struct {
	DamageType    *string      `json:"damageType,omitempty"`
	AddProperties []string     `json:"addProperties,omitempty"`
	ThrownRange   *ThrownRange `json:"thrownRange,omitempty"`
}

// ThrownRange is a thrown weapon's normal and long range in feet.
type ThrownRange struct {
	Normal int `json:"normal"`
	Long   int `json:"long"`
}

// ExtraDamage is damage a weapon's hits add; without a damage type it is the
// weapon's, and When says on which hits it counts.
type ExtraDamage struct {
	Damage     string  `json:"damage"`
	DamageType *string `json:"damageType,omitempty"`
	When       *string `json:"when,omitempty"`
}

// Mechanical reports whether the base declares something to automate; a
// text-only item may still name its base.
func (base *BaseItem) Mechanical() bool {
	return base != nil && (base.Bonus != nil || base.Changes != nil || base.ExtraDamage != nil)
}

// Bonus is one bonus, or a list the player picks from. It encodes as it was
// written, so a published record round-trips exactly.
type Bonus struct {
	Values []int
	List   bool
}

func (bonus Bonus) MarshalJSON() ([]byte, error) {
	if bonus.List || len(bonus.Values) != 1 {
		return json.Marshal(bonus.Values)
	}
	return json.Marshal(bonus.Values[0])
}

func (bonus *Bonus) UnmarshalJSON(body []byte) error {
	var one int
	if json.Unmarshal(body, &one) == nil {
		*bonus = Bonus{Values: []int{one}}
		return nil
	}
	var list []int
	if json.Unmarshal(body, &list) != nil || list == nil {
		return errors.New("a bonus is a whole number or a list of them")
	}
	*bonus = Bonus{Values: list, List: true}
	return nil
}

var errBaseFilter = errors.New("choose each base filter from its options, once")

// baseList checks an optional list: when present it holds 1 to limit
// distinct valid entries.
func baseList(values []string, limit int, valid func(string) bool) bool {
	if values == nil {
		return true
	}
	if len(values) == 0 || len(values) > limit || hasDuplicate(values) {
		return false
	}
	for _, value := range values {
		if !valid(value) {
			return false
		}
	}
	return true
}

func ValidateBaseItem(base BaseItem) error {
	if !slices.Contains(BaseItemKinds, base.Kind) {
		return errors.New(`a base item kind is "weapon" or "armor"`)
	}
	if !baseList(base.IDs, MaxBaseIDs, ValidID) || !baseList(base.Except, MaxBaseIDs, ValidID) {
		return fmt.Errorf("name at most %d base records by id, each once", MaxBaseIDs)
	}
	in := func(options []string) func(string) bool {
		return func(value string) bool { return slices.Contains(options, value) }
	}
	if !baseList(base.Categories, len(WeaponCategories), in(WeaponCategories)) || !baseList(base.Ranges, len(WeaponRanges), in(WeaponRanges)) ||
		!baseList(base.Properties, 20, ValidID) || !baseList(base.ArmorTypes, len(ArmorTypes), in(ArmorTypes)) {
		return errBaseFilter
	}
	if base.Kind == "weapon" && base.ArmorTypes != nil || base.Kind == "armor" && (base.Categories != nil || base.Ranges != nil || base.Properties != nil) {
		return errors.New("filter a weapon by category, range and property, and armor by armor type")
	}
	if base.IDs != nil && (base.Categories != nil || base.Ranges != nil || base.Properties != nil || base.ArmorTypes != nil || base.Except != nil) {
		return errors.New("name the base records or filter them, not both")
	}
	if base.Kind == "armor" && (base.Changes != nil || base.ExtraDamage != nil) {
		return errors.New("only a weapon has changes and extra damage")
	}
	if base.Changes != nil {
		if err := validateWeaponChanges(*base.Changes); err != nil {
			return err
		}
	}
	if err := validateExtraDamage(base.ExtraDamage); err != nil {
		return err
	}
	if base.Bonus != nil {
		return validateBonus(*base.Bonus)
	}
	return nil
}

func validateWeaponChanges(changes WeaponChanges) error {
	if changes.DamageType == nil && changes.AddProperties == nil && changes.ThrownRange == nil {
		return errors.New("a weapon's changes must declare something; leave them out instead")
	}
	if changes.DamageType != nil && !slices.Contains(DamageTypes, *changes.DamageType) {
		return errors.New("choose a damage type")
	}
	if !baseList(changes.AddProperties, 20, ValidID) {
		return errors.New("name added weapon properties by id, each once")
	}
	if thrown := changes.ThrownRange; thrown != nil && (thrown.Normal < 1 || thrown.Long < thrown.Normal || thrown.Long > MaxFeet) {
		return fmt.Errorf("a thrown range is two whole numbers of feet up to %d, the long one not shorter", MaxFeet)
	}
	return nil
}

var damagePattern = regexp.MustCompile(`^[1-9][0-9]?(?:d(?:4|6|8|10|12))?$`)

func validateExtraDamage(extra []ExtraDamage) error {
	if extra != nil && len(extra) == 0 || len(extra) > maxExtraDamage {
		return fmt.Errorf("a weapon has 1 to %d extra damage entries", maxExtraDamage)
	}
	for index, entry := range extra {
		if !damagePattern.MatchString(entry.Damage) {
			return fmt.Errorf("extra damage %d: give dice such as 1d6, or a whole number", index+1)
		}
		if entry.DamageType != nil && !slices.Contains(DamageTypes, *entry.DamageType) {
			return fmt.Errorf("extra damage %d: choose a damage type", index+1)
		}
		if entry.When != nil && !validName(*entry.When, 200) {
			return fmt.Errorf("extra damage %d: when must be one line of at most 200 characters", index+1)
		}
	}
	return nil
}

func validateBonus(bonus Bonus) error {
	valid := len(bonus.Values) > 0 && len(bonus.Values) <= MaxBonus && !hasDuplicate(bonus.Values)
	for _, value := range bonus.Values {
		valid = valid && value >= 1 && value <= MaxBonus
	}
	if !valid {
		return fmt.Errorf("a bonus is a whole number from 1 to %d, or a list of them", MaxBonus)
	}
	return nil
}

// FocusTargets are what a spellcasting focus's bonus may raise: the Engine's
// spell effect targets.
var FocusTargets = []string{"spellAttack", "spellSaveDC"}

// SpellcastingFocus is the Engine's spellcastingFocus
// (internal/rules/spellcasting_focus.go): the item's magic bonus also raises
// spell attack rolls, spell save DCs or both, for the listed classes or every
// class. A weapon or armor focus shares its base item's bonus; any other focus
// has its own.
type SpellcastingFocus struct {
	AppliesTo []string `json:"appliesTo"`
	Classes   []string `json:"classes,omitempty"`
	Bonus     *Bonus   `json:"bonus,omitempty"`
}

// ValidateSpellcastingFocus checks a focus with its item's base, because the
// bonus comes from exactly one of them.
func ValidateSpellcastingFocus(focus SpellcastingFocus, base *BaseItem) error {
	if !baseList(focus.AppliesTo, len(FocusTargets), func(value string) bool { return slices.Contains(FocusTargets, value) }) || focus.AppliesTo == nil {
		return errors.New("a spellcasting focus raises spell attack rolls, spell save DCs or both")
	}
	if !baseList(focus.Classes, MaxBaseIDs, ValidID) {
		return fmt.Errorf("name at most %d classes by id, each once", MaxBaseIDs)
	}
	switch {
	case base != nil && focus.Bonus != nil:
		return errors.New("a weapon or armor focus uses the weapon's or armor's bonus")
	case base != nil && base.Bonus == nil:
		return errors.New("give the weapon or armor a bonus for the focus to add")
	case base != nil:
		return nil
	case focus.Bonus == nil:
		return errors.New("give the spellcasting focus a bonus")
	}
	return validateBonus(*focus.Bonus)
}
