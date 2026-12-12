#!/usr/bin/env python3
"""Build base stats for Retail encounter armor from local game tables."""

import argparse
from bisect import bisect_right
import csv
import json
import math
from pathlib import Path

ARMOR = {1: ("Cloth", "Clothmodifier"), 2: ("Leather", "Leathermodifier"),
         3: ("Mail", "Chainmodifier"), 4: ("Plate", "Platemodifier")}
# Inventory slot, displayed slot and stat-budget column.
SLOTS = {1: (1, 0), 3: (3, 1), 5: (5, 0), 6: (6, 1), 7: (7, 0),
         8: (8, 1), 9: (9, 2), 10: (10, 1), 20: (5, 0)}
QUALITY_BUDGET = {2: "Good", 3: "Superior", 4: "Epic", 5: "Epic"}
PRIMARY = {3, 4, 5, 71, 72, 73, 74}
SECONDARY = {32, 36, 40, 49, 61, 62, 63, 64}
SUPPORTED_STATS = PRIMARY | SECONDARY | {7}


def keyed_table(folder, name, key="ID", separator=",", extension="csv"):
    with (folder / f"{name}.{extension}").open(encoding="utf-8-sig", newline="") as source:
        return {int(row[key]): row for row in csv.DictReader(source, delimiter=separator)}


def round_stat(value):
    return math.floor(value + 0.5)


def legacy_level_curve(folder):
    points = sorted((float(row["Pos_0"]), float(row["Pos_1"]))
                    for row in keyed_table(folder, "CurvePoint").values()
                    if row["CurveID"] == "92181")
    levels = [x for x, _ in points]

    def scale(level):
        after = bisect_right(levels, level)
        if after == 0 or after == len(points):
            return None
        x0, y0 = points[after - 1]
        x1, y1 = points[after]
        return round_stat(y0 + (y1 - y0) * (level - x0) / (x1 - x0))

    return scale


def generate(folder, journal):
    types = keyed_table(folder, "Item")
    armor = keyed_table(folder, "ItemArmorTotal", "ItemLevel")
    quality = keyed_table(folder, "ItemArmorQuality")
    location = keyed_table(folder, "ArmorLocation")
    budgets = keyed_table(folder, "RandPropPoints")
    stamina = keyed_table(folder, "StaminaMultByILvl", "Item Level", "\t", "txt")
    ratings = keyed_table(folder, "CombatRatingsMultByILvl", "Item Level", "\t", "txt")
    legacy_level = legacy_level_curve(folder)
    appearances = keyed_table(folder, "ItemAppearance")
    modified = {int(row["ItemID"]): int(row["ItemAppearanceID"])
                for row in keyed_table(folder, "ItemModifiedAppearance").values()
                if row["ItemAppearanceModifierID"] == "0"}
    gear = {}
    with (folder / "ItemSparse.csv").open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            item_id = int(row["ID"])
            if str(item_id) not in journal or int(row["ExpansionID"]) < 10:
                continue
            item = types.get(item_id)
            if not item or item["ClassID"] != "4":
                continue
            material = int(item["SubclassID"])
            slot = int(row["InventoryType"])
            rarity = int(row["OverallQualityID"])
            if material not in ARMOR or slot not in SLOTS or rarity not in QUALITY_BUDGET:
                continue
            if any(int(row[key]) for key in ("PlayerLevelToItemLevelCurveID",
                                            "ItemLevelOffsetCurveID", "ItemLevelOffsetItemLevel",
                                            "SocketType_0", "SocketType_1", "SocketType_2")):
                continue
            stat_budget = [(int(row[f"StatModifier_bonusStat_{index}"]),
                            int(row[f"StatPercentEditor_{index}"]))
                           for index in range(10) if int(row[f"StatPercentEditor_{index}"])]
            if not stat_budget or any(stat not in SUPPORTED_STATS or pct < 0
                                      for stat, pct in stat_budget):
                continue
            if any(float(row[f"StatPercentageOfSocket_{index}"]) for index in range(10)):
                continue
            level = int(row["ItemLevel"])
            era = int(row["ItemSquishEraID"]) or int(item["ItemSquishEraID"])
            if era == 0:
                level = legacy_level(level)
            elif era != 2:
                continue
            if not all(level in table for table in (armor, quality, budgets, stamina, ratings)):
                continue

            equip_slot, budget_column = SLOTS[slot]
            material_column, location_column = ARMOR[material]
            base_armor = (float(armor[level][material_column]) *
                          float(quality[level][f"Qualitymod_{rarity}"]) *
                          float(location[equip_slot][location_column]))
            budget = float(budgets[level][f"{QUALITY_BUDGET[rarity]}F_{budget_column}"])
            stats = {}
            for stat, percent in stat_budget:
                value = budget * percent / 10000
                if stat == 7:
                    value *= float(stamina[level]["Armor Multiplier"])
                elif stat in SECONDARY:
                    value *= float(ratings[level]["Armor Multiplier"])
                stats[stat] = stats.get(stat, 0) + round_stat(value)
            gear[item_id] = [level, equip_slot, material, rarity, int(row["Bonding"]),
                             int(row["RequiredLevel"]), round_stat(base_armor), stats]
            appearance = appearances.get(modified.get(item_id), {})
            icon = int(item["IconFileDataID"]) or int(appearance.get("DefaultIconFileDataID", 0))
            if icon == 5359649:
                gear[item_id].append("nerubian-cloth-chest")
    return gear


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tables", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    journal = (root / "src/instance-journal-data.js").read_text(encoding="utf-8")
    items = json.loads(journal.split("export default ", 1)[1].strip().removesuffix(";"))["items"]
    gear = generate(args.tables, items)
    if not gear:
        raise SystemExit("No gear records matched the encounter journal.")
    data = ",\n".join(f"  {item}: {json.dumps(gear[item], separators=(',', ':'))}" for item in sorted(gear))
    (root / "scripts/item-gear-data.js").write_text(
        f"// Generated by extract-item-gear.py. Retail base armor and attributes.\nexport default {{\n{data},\n}};\n",
        encoding="utf-8")


if __name__ == "__main__":
    main()
