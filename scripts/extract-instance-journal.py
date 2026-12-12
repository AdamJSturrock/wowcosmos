#!/usr/bin/env python3
"""Build encounter loot and ability data from local CSV files."""

import argparse
from collections import defaultdict
from csv import DictReader
import json
from pathlib import Path


def rows(table, data_dir):
    path = data_dir / f"{table}.csv"
    with path.open(encoding="utf-8-sig", newline="") as csv_file:
        yield from DictReader(csv_file)


def build_journal(data_dir):
    encounters = {
        int(row["ID"]): int(row["JournalInstanceID"])
        for row in rows("JournalEncounter", data_dir)
        if int(row["JournalInstanceID"]) > 0
    }
    item_ids = defaultdict(dict)
    for row in rows("JournalEncounterItem", data_dir):
        encounter, item = int(row["JournalEncounterID"]), int(row["ItemID"])
        if encounter in encounters and item > 0 and row["FactionMask"] == "-1" \
                and row["DisplaySeasonID"] == "0" and row["WorldStateExpressionID"] == "0":
            item_ids[encounter][item] = None

    spell_ids = defaultdict(dict)
    for row in rows("JournalEncounterSection", data_dir):
        encounter, spell = int(row["JournalEncounterID"]), int(row["SpellID"])
        if encounter in encounters and spell > 0 and row["Type"] == "2" and row["DifficultyMask"] != "0":
            spell_ids[encounter][spell] = None

    wanted_items = {item for ids in item_ids.values() for item in ids}
    wanted_spells = {spell for ids in spell_ids.values() for spell in ids}
    items = {
        int(row["ID"]): row["Display_lang"]
        for row in rows("ItemSparse", data_dir)
        if int(row["ID"]) in wanted_items and row["Display_lang"].strip()
    }
    spells = {
        int(row["ID"]): row["Name_lang"]
        for row in rows("SpellName", data_dir)
        if int(row["ID"]) in wanted_spells and row["Name_lang"].strip()
    }
    details = {}
    for encounter, instance in sorted(encounters.items()):
        loot = [item for item in item_ids[encounter] if item in items]
        abilities = [spell for spell in spell_ids[encounter] if spell in spells]
        if loot or abilities:
            details[f"{instance}:{encounter}"] = [loot, abilities]
    return {"entries": details, "items": items, "spells": spells}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("data_dir", type=Path, help="Directory containing the journal CSV files")
    args = parser.parse_args()
    journal = build_journal(args.data_dir)
    print("// Encounter Journal loot and abilities. Availability varies by difficulty.")
    print("export default " + json.dumps(journal, ensure_ascii=False, separators=(",", ":")) + ";")


if __name__ == "__main__":
    main()
