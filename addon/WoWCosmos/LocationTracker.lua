-- WoWCosmos Location Tracker & Zone/Raid Tour Toast
-- Tracks exploration discoveries and offers unobtrusive audio tour prompts on arrival.

local _, NS = ...
local WoWCosmos = NS.Addon
local Skin = WoWCosmos.Skin

local Tracker = {
  lastPlaceId = nil,
  toastFrame = nil,
  toastHideTimer = 0,
  activePromptTour = nil,
  activePromptStopIndex = 1,
  activePromptPlaceId = nil,
}

WoWCosmos.LocationTracker = Tracker

local function CreateToastFrame()
  local f = CreateFrame("Frame", "WoWCosmosTourToast", UIParent)
  f:SetSize(466, 126)
  f:SetPoint("TOP", UIParent, "TOP", 0, -110)
  f:SetFrameStrata("DIALOG")
  f:SetClampedToScreen(true)
  f:SetMovable(true)
  f:EnableMouse(true)
  f:RegisterForDrag("LeftButton")
  f:SetScript("OnDragStart", f.StartMoving)
  f:SetScript("OnDragStop", f.StopMovingOrSizing)
  f:Hide()

  Skin.Panel(f)
  local cover = Skin.Art(f)
  cover:SetPoint("TOPLEFT", f, "TOPLEFT", 4, -4)
  cover:SetSize(146, 118)
  Skin.ArtBorder(f, cover)
  f.cover = cover

  local kicker = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  kicker:SetPoint("TOPLEFT", f, "TOPLEFT", 164, -14)
  kicker:SetPoint("RIGHT", f, "RIGHT", -30, 0)
  kicker:SetJustifyH("LEFT")
  kicker:SetTextColor(0.85, 0.72, 0.30)
  f.kicker = kicker

  local title = f:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  title:SetPoint("TOPLEFT", kicker, "BOTTOMLEFT", 0, -3)
  title:SetPoint("RIGHT", f, "RIGHT", -18, 0)
  title:SetJustifyH("LEFT")
  title:SetMaxLines(2)
  Skin.Heading(title, 17)
  f.title = title

  local subtitle = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  subtitle:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -2)
  subtitle:SetPoint("RIGHT", f, "RIGHT", -18, 0)
  subtitle:SetJustifyH("LEFT")
  subtitle:SetWordWrap(false)
  subtitle:SetTextColor(0.70, 0.76, 0.86)
  f.subtitle = subtitle

  local closeBtn = Skin.Button(f)
  closeBtn:SetText("×")
  closeBtn:SetSize(22, 22)
  closeBtn:SetPoint("TOPRIGHT", f, "TOPRIGHT", -3, -3)
  closeBtn:SetScript("OnClick", function()
    f:Hide()
  end)

  local playBtn = Skin.Button(f, nil, "primary")
  playBtn:SetSize(118, 22)
  playBtn:SetPoint("BOTTOMLEFT", f, "BOTTOMLEFT", 164, 10)
  playBtn:SetText("Play Audio Tour")
  playBtn:SetScript("OnClick", function()
    f:Hide()
    if Tracker.activePromptTour and WoWCosmos.UI then
      WoWCosmos.UI:OpenTour(Tracker.activePromptTour.id, Tracker.activePromptStopIndex, true)
    end
  end)
  f.playBtn = playBtn

  local loreBtn = Skin.Button(f)
  loreBtn:SetSize(92, 22)
  loreBtn:SetPoint("LEFT", playBtn, "RIGHT", 6, 0)
  loreBtn:SetText("Read Lore")
  loreBtn:SetScript("OnClick", function()
    f:Hide()
    if Tracker.activePromptPlaceId and WoWCosmos.UI then
      WoWCosmos.UI:OpenLore(Tracker.activePromptPlaceId)
    end
  end)
  f.loreBtn = loreBtn

  local muteBtn = Skin.Button(f)
  muteBtn:SetSize(74, 22)
  muteBtn:SetPoint("LEFT", loreBtn, "RIGHT", 6, 0)
  muteBtn:SetText("Dismiss")
  muteBtn:SetScript("OnClick", function()
    if Tracker.activePromptPlaceId and WoWCosmos.db then
      WoWCosmos.db.dismissedPrompts[Tracker.activePromptPlaceId] = true
    end
    f:Hide()
  end)
  f.muteBtn = muteBtn

  return f
end

function Tracker:ShowPrompt(placeId, tour, stopIndex)
  if not WoWCosmos.db or not WoWCosmos.db.autoPromptOnZone then return end
  if WoWCosmos.db.dismissedPrompts[placeId] then return end
  if WoWCosmos.db.hideToastInCombat and InCombatLockdown and InCombatLockdown() then return end
  if WoWCosmos.Audio and WoWCosmos.Audio:IsPlaying() then return end

  if not self.toastFrame then
    self.toastFrame = CreateToastFrame()
  end

  local stop = tour.stops and tour.stops[stopIndex]
  self.activePromptTour = tour
  self.activePromptStopIndex = stopIndex
  self.activePromptPlaceId = placeId

  local label = (tour.category == "raid-chronicle") and "RAID AUDIO TOUR AVAILABLE" or "ZONE AUDIO TOUR AVAILABLE"
  Skin.Paint(self.toastFrame.cover, Skin.ForTour(tour.id), 146, 118)
  self.toastFrame.kicker:SetText(label)
  self.toastFrame.title:SetText(tour.title or "WoWCosmos Tour")
  self.toastFrame.subtitle:SetText(stop and ((stop.eraLabel or "Chapter") .. " — " .. (stop.title or "")) or (tour.durationLabel or ""))
  self.toastFrame:Show()

  if C_Timer and C_Timer.After then
    local shownPlace = placeId
    C_Timer.After(14, function()
      if Tracker.toastFrame and Tracker.toastFrame:IsShown() and Tracker.activePromptPlaceId == shownPlace then
        Tracker.toastFrame:Hide()
      end
    end)
  end
end

function Tracker:EvaluateLocation()
  local placeId, displayName, kind = WoWCosmos.MapLookup:GetCurrentPlaceId()
  if not placeId or placeId == self.lastPlaceId then
    return
  end

  self.lastPlaceId = placeId
  WoWCosmos:MarkPlaceVisited(placeId)
  WoWCosmos:Fire("LOCATION_CHANGED", placeId, displayName, kind)

  local tours = WoWCosmos.MapLookup:GetToursForPlace(placeId)
  if tours and #tours > 0 then
    local preferred = tours[1]
    local stopIdx = 1
    -- Prefer raid-chronicle when inside an instance
    if kind == "raid" or kind == "party" then
      for i = 1, #tours do
        if tours[i].raidId == placeId or tours[i].category == "raid-chronicle" then
          preferred = tours[i]
          break
        end
      end
    end
    if preferred.stops then
      for i = 1, #preferred.stops do
        if preferred.stops[i].placeId == placeId then
          stopIdx = i
          break
        end
      end
    end
    self:ShowPrompt(placeId, preferred, stopIdx)
  end
end

function Tracker:Initialize()
  local frame = CreateFrame("Frame")
  frame:RegisterEvent("PLAYER_ENTERING_WORLD")
  frame:RegisterEvent("ZONE_CHANGED_NEW_AREA")
  frame:RegisterEvent("ZONE_CHANGED")
  frame:RegisterEvent("PLAYER_REGEN_DISABLED")
  frame:SetScript("OnEvent", function(_, event)
    if event == "PLAYER_REGEN_DISABLED" then
      if WoWCosmos.db and WoWCosmos.db.hideToastInCombat and Tracker.toastFrame then
        Tracker.toastFrame:Hide()
      end
      return
    end
    if C_Timer and C_Timer.After then
      C_Timer.After(1.0, function()
        Tracker:EvaluateLocation()
      end)
    else
      Tracker:EvaluateLocation()
    end
  end)
end
