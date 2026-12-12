-- WoWCosmos Core Bootstrap & SavedVariables
-- Companion addon for https://wowcosmos.com

local ADDON_NAME, NS = ...

local WoWCosmos = {}
_G.WoWCosmos = WoWCosmos
NS.Addon = WoWCosmos

WoWCosmos.name = ADDON_NAME
WoWCosmos.version = "1.1.2"
WoWCosmos.website = "https://wowcosmos.com"
WoWCosmos.audioPacks = {}
WoWCosmos.callbacks = {}
WoWCosmos.Data = {
  Lore = {},
  Tours = {},
  TourById = {},
  ToursByPlace = {},
  MapIdToPlace = {},
  NameToPlace = {},
  InstanceNameToPlace = {},
  Stats = {},
}

local DEFAULTS = {
  soundChannel = "Dialog",
  autoPromptOnZone = true,
  autoAdvanceChapters = true,
  playThemeBed = false,
  showSubtitles = true,
  hideToastInCombat = true,
  showMinimapButton = true,
  minimapAngle = 225,
  showWorldMapPanel = true,
  visitedPlaces = {},
  completedChapters = {},
  dismissedPrompts = {},
  favorites = {},
}

function WoWCosmos:Print(msg)
  DEFAULT_CHAT_FRAME:AddMessage("|cFFD4AF37[WoWCosmos]|r " .. tostring(msg))
end

function WoWCosmos:IsAddOnLoadedCompat(name)
  if C_AddOns and C_AddOns.IsAddOnLoaded then
    return C_AddOns.IsAddOnLoaded(name)
  elseif IsAddOnLoaded then
    return IsAddOnLoaded(name)
  end
  return false
end

function WoWCosmos:RegisterAudioPack(packKey, info)
  self.audioPacks[packKey] = info
  self:Fire("PACKS_CHANGED", packKey, info)
end

function WoWCosmos:GetAudioPackForCategory(category)
  for _, pack in pairs(self.audioPacks) do
    if pack.categories and pack.categories[category] then
      return pack
    end
  end
  return nil
end

function WoWCosmos:On(event, fn)
  if not self.callbacks[event] then
    self.callbacks[event] = {}
  end
  table.insert(self.callbacks[event], fn)
end

function WoWCosmos:Fire(event, ...)
  local list = self.callbacks[event]
  if not list then return end
  for i = 1, #list do
    local ok, err = pcall(list[i], ...)
    if not ok then
      self:Print("Internal error (" .. tostring(event) .. "): " .. tostring(err))
    end
  end
end

function WoWCosmos:InitDB()
  if type(WoWCosmosDB) ~= "table" then
    WoWCosmosDB = {}
  end
  for k, v in pairs(DEFAULTS) do
    if WoWCosmosDB[k] == nil or (type(v) == "table" and type(WoWCosmosDB[k]) ~= "table") then
      if type(v) == "table" then
        WoWCosmosDB[k] = {}
      else
        WoWCosmosDB[k] = v
      end
    end
  end
  self.db = WoWCosmosDB
end

function WoWCosmos:CountTable(tbl)
  local n = 0
  if type(tbl) == "table" then
    for _ in pairs(tbl) do
      n = n + 1
    end
  end
  return n
end

function WoWCosmos:MarkPlaceVisited(placeId)
  if not placeId or not self.db then return false end
  if not self.db.visitedPlaces[placeId] then
    self.db.visitedPlaces[placeId] = time()
    self:Fire("DISCOVERY_UPDATED", placeId)
    return true
  end
  return false
end

function WoWCosmos:MarkChapterCompleted(tourId, stopId)
  if not tourId or not stopId or not self.db then return end
  local key = tourId .. "/" .. stopId
  if not self.db.completedChapters[key] then
    self.db.completedChapters[key] = true
    self:Fire("PROGRESS_UPDATED", tourId, stopId)
  end
end

function WoWCosmos:IsChapterCompleted(tourId, stopId)
  if not tourId or not stopId or not self.db then return false end
  return self.db.completedChapters[tourId .. "/" .. stopId] == true
end

function WoWCosmos:BuildIndexes()
  local tours = self.Data.Tours or {}
  local byId = {}
  local byPlace = {}

  for i = 1, #tours do
    local tour = tours[i]
    byId[tour.id] = tour
    local seenPlaces = {}
    if tour.raidId then
      seenPlaces[tour.raidId] = true
      byPlace[tour.raidId] = byPlace[tour.raidId] or {}
      table.insert(byPlace[tour.raidId], tour)
    end
    if tour.stops then
      for j = 1, #tour.stops do
        local stop = tour.stops[j]
        if stop.placeId and not seenPlaces[stop.placeId] then
          seenPlaces[stop.placeId] = true
          byPlace[stop.placeId] = byPlace[stop.placeId] or {}
          table.insert(byPlace[stop.placeId], tour)
        end
      end
    end
  end

  self.Data.TourById = byId
  self.Data.ToursByPlace = byPlace
end

-- Retail Addon Compartment callbacks
function WoWCosmos_OnAddonCompartmentClick(_, buttonName)
  if buttonName == "RightButton" then
    if WoWCosmos.Audio and WoWCosmos.Audio:IsPlaying() then
      WoWCosmos.Audio:Stop()
    else
      WoWCosmos:PlayTourForCurrentLocation()
    end
  else
    WoWCosmos:ToggleMainWindow()
  end
end

function WoWCosmos_OnAddonCompartmentEnter(_, menuButtonFrame)
  GameTooltip:SetOwner(menuButtonFrame, "ANCHOR_LEFT")
  GameTooltip:AddLine("|cFFD4AF37WoWCosmos|r  |cFF94A3B8v" .. WoWCosmos.version .. "|r")
  GameTooltip:AddLine("Interactive Atlas, Lore Codex & Audio Tours", 0.85, 0.88, 0.95)
  GameTooltip:AddLine(" ")
  GameTooltip:AddLine("Left-Click: Open WoWCosmos Atlas", 1, 0.82, 0)
  GameTooltip:AddLine("Right-Click: Play / Stop tour for current zone", 0.7, 0.9, 1)
  GameTooltip:Show()
end

function WoWCosmos_OnAddonCompartmentLeave()
  GameTooltip:Hide()
end

function WoWCosmos:PlayTourForCurrentLocation()
  local placeId = self.MapLookup and self.MapLookup:GetCurrentPlaceId()
  if placeId then
    local tours = self.Data.ToursByPlace[placeId]
    if tours and tours[1] then
      local stopIdx = 1
      for i = 1, #tours[1].stops do
        if tours[1].stops[i].placeId == placeId then
          stopIdx = i
          break
        end
      end
      if self.UI then
        self.UI:OpenTour(tours[1].id, stopIdx, true)
      elseif self.Audio then
        self.Audio:Play(tours[1].id, stopIdx)
      end
      return true
    end
  end
  self:Print("No narrated tour is tied directly to this zone yet. Opening the full tour library.")
  self:ToggleMainWindow(true, "tours")
  return false
end

function WoWCosmos:ToggleMainWindow(forceShow, tabKey)
  if self.UI then
    self.UI:Toggle(forceShow, tabKey)
  end
end

-- Slash commands: /wc, /wowcosmos, /cosmos
SLASH_WOWCOSMOS1 = "/wc"
SLASH_WOWCOSMOS2 = "/wowcosmos"
SLASH_WOWCOSMOS3 = "/cosmos"

SlashCmdList["WOWCOSMOS"] = function(input)
  local cmd, rest = (input or ""):match("^%s*(%S*)%s*(.-)%s*$")
  cmd = string.lower(cmd or "")

  if cmd == "" or cmd == "open" or cmd == "show" then
    WoWCosmos:ToggleMainWindow(true)
  elseif cmd == "tours" or cmd == "tour" then
    WoWCosmos:ToggleMainWindow(true, "tours")
  elseif cmd == "lore" or cmd == "codex" then
    WoWCosmos:ToggleMainWindow(true, "lore")
  elseif cmd == "here" or cmd == "zone" then
    WoWCosmos:ToggleMainWindow(true, "here")
  elseif cmd == "settings" or cmd == "options" or cmd == "packs" then
    WoWCosmos:ToggleMainWindow(true, "settings")
  elseif cmd == "play" then
    if rest and rest ~= "" then
      local tour = WoWCosmos.Data.TourById[rest]
      if not tour then
        local needle = string.lower(rest)
        for i = 1, #WoWCosmos.Data.Tours do
          local candidate = WoWCosmos.Data.Tours[i]
          if string.find(string.lower(candidate.title), needle, 1, true)
            or string.find(string.lower(candidate.id), needle, 1, true) then
            tour = candidate
            break
          end
        end
      end
      if tour then
        WoWCosmos.UI:OpenTour(tour.id, 1, true)
      else
        WoWCosmos:Print("Could not find a tour matching '" .. rest .. "'.")
      end
    else
      WoWCosmos:PlayTourForCurrentLocation()
    end
  elseif cmd == "stop" then
    if WoWCosmos.Audio then WoWCosmos.Audio:Stop() end
  elseif cmd == "next" then
    if WoWCosmos.Audio then WoWCosmos.Audio:NextChapter() end
  elseif cmd == "prev" or cmd == "previous" then
    if WoWCosmos.Audio then WoWCosmos.Audio:PrevChapter() end
  elseif cmd == "minimap" then
    WoWCosmos.db.showMinimapButton = not WoWCosmos.db.showMinimapButton
    if WoWCosmos.UI and WoWCosmos.UI.UpdateMinimapVisibility then
      WoWCosmos.UI:UpdateMinimapVisibility()
    end
    WoWCosmos:Print("Minimap button " .. (WoWCosmos.db.showMinimapButton and "shown." or "hidden."))
  elseif cmd == "reset" then
    WoWCosmos.db.dismissedPrompts = {}
    WoWCosmos:Print("Cleared dismissed zone tour prompts.")
  else
    WoWCosmos:Print("Commands: /wc [tours | lore | here | play <name> | stop | next | prev | minimap | settings | reset]")
  end
end

local eventFrame = CreateFrame("Frame")
eventFrame:RegisterEvent("ADDON_LOADED")
eventFrame:RegisterEvent("PLAYER_LOGIN")
eventFrame:SetScript("OnEvent", function(_, event, arg1)
  if event == "ADDON_LOADED" and arg1 == ADDON_NAME then
    WoWCosmos:InitDB()
    WoWCosmos:BuildIndexes()
  elseif event == "PLAYER_LOGIN" then
    if WoWCosmos.UI and WoWCosmos.UI.Initialize then
      WoWCosmos.UI:Initialize()
    end
    if WoWCosmos.WorldMap and WoWCosmos.WorldMap.Initialize then
      WoWCosmos.WorldMap:Initialize()
    end
    if WoWCosmos.LocationTracker and WoWCosmos.LocationTracker.Initialize then
      WoWCosmos.LocationTracker:Initialize()
    end
    local stats = WoWCosmos.Data.Stats or {}
    local packCount = WoWCosmos:CountTable(WoWCosmos.audioPacks)
    WoWCosmos:Print(string.format(
      "Loaded v%s — %d Audio Tours, %d Lore Entries, %d/2 Audio Packs active. Type |cFFFFD100/wc|r to open.",
      WoWCosmos.version,
      stats.tourCount or #WoWCosmos.Data.Tours,
      stats.loreCount or 0,
      packCount
    ))
  end
end)
