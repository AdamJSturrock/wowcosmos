-- WoWCosmos Map & Location Lookup
-- Resolves WoW uiMapIDs, instance names, and zone names to WoWCosmos placeIds.

local _, NS = ...
local WoWCosmos = NS.Addon

local MapLookup = {}
WoWCosmos.MapLookup = MapLookup

local function NormalizeName(str)
  if not str or str == "" then return "" end
  local s = string.lower(str)
  s = s:gsub("['’`]", "")
  s = s:gsub("[^a-z0-9]+", "-")
  s = s:gsub("^%-+", ""):gsub("%-+$", "")
  return s
end

MapLookup.NormalizeName = NormalizeName

function MapLookup:ResolveByName(name)
  if not name or name == "" then return nil end
  local norm = NormalizeName(name)
  if norm == "" then return nil end

  local data = WoWCosmos.Data
  if data.Lore[norm] then return norm end
  if data.NameToPlace[norm] then return data.NameToPlace[norm] end
  if data.InstanceNameToPlace[norm] then return data.InstanceNameToPlace[norm] end

  -- Try stripping leading "the-" or adding "the-"
  local noThe = norm:gsub("^the%-", "")
  if noThe ~= norm then
    if data.Lore[noThe] then return noThe end
    if data.NameToPlace[noThe] then return data.NameToPlace[noThe] end
    if data.InstanceNameToPlace[noThe] then return data.InstanceNameToPlace[noThe] end
  else
    local withThe = "the-" .. norm
    if data.Lore[withThe] then return withThe end
    if data.NameToPlace[withThe] then return data.NameToPlace[withThe] end
  end

  return nil
end

function MapLookup:ResolveMapID(mapID)
  if not mapID then return nil end
  local data = WoWCosmos.Data
  if data.MapIdToPlace[mapID] then
    return data.MapIdToPlace[mapID]
  end

  if C_Map and C_Map.GetMapInfo then
    local info = C_Map.GetMapInfo(mapID)
    if info and info.name then
      local resolved = self:ResolveByName(info.name)
      if resolved then return resolved end
    end
    -- Check parent map if current map is a floor/micro-dungeon
    if info and info.parentMapID and info.parentMapID ~= 0 and info.parentMapID ~= mapID then
      if data.MapIdToPlace[info.parentMapID] then
        return data.MapIdToPlace[info.parentMapID]
      end
      local parentInfo = C_Map.GetMapInfo(info.parentMapID)
      if parentInfo and parentInfo.name then
        local parentResolved = self:ResolveByName(parentInfo.name)
        if parentResolved then return parentResolved end
      end
    end
  end

  return nil
end

function MapLookup:GetCurrentPlaceId()
  -- 1. Check active dungeon/raid instance first (most specific)
  if GetInstanceInfo then
    local instanceName, instanceType = GetInstanceInfo()
    if instanceType == "raid" or instanceType == "party" or instanceType == "scenario" then
      local instPlace = self:ResolveByName(instanceName)
      if instPlace then
        return instPlace, instanceName, instanceType
      end
    end
  end

  -- 2. Check subzone name (for landmarks, capitals, hubs)
  local subZone = GetSubZoneText and GetSubZoneText() or ""
  if subZone ~= "" then
    local subPlace = self:ResolveByName(subZone)
    if subPlace then
      return subPlace, subZone, "subzone"
    end
  end

  -- 3. Check modern uiMapID
  if C_Map and C_Map.GetBestMapForUnit then
    local mapID = C_Map.GetBestMapForUnit("player")
    if mapID then
      local mapPlace = self:ResolveMapID(mapID)
      if mapPlace then
        local info = C_Map.GetMapInfo(mapID)
        return mapPlace, (info and info.name) or GetRealZoneText() or mapPlace, "zone"
      end
    end
  end

  -- 4. Fallback to RealZoneText / ZoneText (Classic compatibility)
  local zoneName = (GetRealZoneText and GetRealZoneText()) or (GetZoneText and GetZoneText()) or ""
  if zoneName ~= "" then
    local zonePlace = self:ResolveByName(zoneName)
    if zonePlace then
      return zonePlace, zoneName, "zone"
    end
  end

  return nil, zoneName, "unknown"
end

function MapLookup:GetToursForPlace(placeId)
  if not placeId then return {} end
  return WoWCosmos.Data.ToursByPlace[placeId] or {}
end
