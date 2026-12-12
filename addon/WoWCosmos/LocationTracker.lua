-- WoWCosmos Location Tracker & Zone/Raid Tour Toast
-- Tracks exploration discoveries and offers unobtrusive audio tour prompts on arrival.

local _, NS = ...
local WoWCosmos = NS.Addon
local Skin = WoWCosmos.Skin

local Tracker = {
  lastPlaceId = nil,
  toastFrame = nil,
  pendingPrompt = nil,
  activePrompt = nil,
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
    Tracker:HidePrompt()
  end)

  local playBtn = Skin.Button(f, nil, "primary")
  playBtn:SetSize(118, 22)
  playBtn:SetPoint("BOTTOMLEFT", f, "BOTTOMLEFT", 164, 10)
  playBtn:SetText("Play Audio Tour")
  playBtn:SetScript("OnClick", function()
    local prompt = Tracker:TakePrompt()
    if prompt and WoWCosmos.UI then
      WoWCosmos.UI:OpenTour(prompt.tour.id, prompt.stopIndex, true)
    end
  end)
  f.playBtn = playBtn

  local loreBtn = Skin.Button(f)
  loreBtn:SetSize(92, 22)
  loreBtn:SetPoint("LEFT", playBtn, "RIGHT", 6, 0)
  loreBtn:SetText("Read Lore")
  loreBtn:SetScript("OnClick", function()
    local prompt = Tracker:TakePrompt()
    if prompt and WoWCosmos.UI then
      WoWCosmos.UI:OpenLore(prompt.placeId)
    end
  end)
  f.loreBtn = loreBtn

  local muteBtn = Skin.Button(f)
  muteBtn:SetSize(74, 22)
  muteBtn:SetPoint("LEFT", loreBtn, "RIGHT", 6, 0)
  muteBtn:SetText("Dismiss")
  muteBtn:SetScript("OnClick", function()
    local prompt = Tracker:TakePrompt()
    if prompt and WoWCosmos.db then
      WoWCosmos.db.dismissedPrompts[prompt.placeId] = true
    end
  end)
  f.muteBtn = muteBtn

  return f
end

function Tracker:HidePrompt()
  self.activePrompt = nil
  if self.toastFrame then self.toastFrame:Hide() end
end

function Tracker:TakePrompt()
  local prompt = self.activePrompt
  self:HidePrompt()
  -- A zone event can arrive before the delayed lookup updates the toast.
  if prompt and prompt.placeId == WoWCosmos.MapLookup:GetCurrentPlaceId() then
    return prompt
  end
end

function Tracker:ShowPendingPrompt()
  local prompt = self.pendingPrompt
  if not prompt then return end
  local db = WoWCosmos.db
  if not db or not db.autoPromptOnZone or db.dismissedPrompts[prompt.placeId] then
    self.pendingPrompt = nil
    return
  end
  if db.hideToastInCombat and InCombatLockdown and InCombatLockdown() then return end
  if WoWCosmos.Audio and WoWCosmos.Audio:IsPlaying() then return end

  if not self.toastFrame then
    self.toastFrame = CreateToastFrame()
  end

  local tour = prompt.tour
  local stop = tour.stops and tour.stops[prompt.stopIndex]
  self.pendingPrompt = nil
  self.activePrompt = prompt

  local label = (tour.category == "raid-chronicle") and "RAID AUDIO TOUR AVAILABLE" or "ZONE AUDIO TOUR AVAILABLE"
  Skin.Paint(self.toastFrame.cover, Skin.ForTour(tour.id), 146, 118)
  self.toastFrame.kicker:SetText(label)
  self.toastFrame.title:SetText(tour.title or "WoWCosmos Tour")
  self.toastFrame.subtitle:SetText(stop and ((stop.eraLabel or "Chapter") .. " — " .. (stop.title or "")) or (tour.durationLabel or ""))
  self.toastFrame:Show()

  if C_Timer and C_Timer.After then
    C_Timer.After(14, function()
      if self.activePrompt == prompt then self:HidePrompt() end
    end)
  end
end

function Tracker:EvaluateLocation()
  local placeId, displayName, kind = WoWCosmos.MapLookup:GetCurrentPlaceId()
  if placeId ~= self.lastPlaceId then
    self.lastPlaceId = placeId
    self.pendingPrompt = nil
    self:HidePrompt()
    WoWCosmos:MarkPlaceVisited(placeId)
    WoWCosmos:Fire("LOCATION_CHANGED", placeId, displayName, kind)

    local tours = WoWCosmos.MapLookup:GetToursForPlace(placeId)
    if tours and #tours > 0 then
      local preferred = tours[1]
      local stopIndex = 1
      -- Prefer the matching raid tour when inside an instance.
      if kind == "raid" or kind == "party" then
        for i = 1, #tours do
          if tours[i].raidId == placeId or tours[i].category == "raid-chronicle" then
            preferred = tours[i]
            break
          end
        end
      end
      for i, stop in ipairs(preferred.stops or {}) do
        if stop.placeId == placeId then
          stopIndex = i
          break
        end
      end
      self.pendingPrompt = { placeId = placeId, tour = preferred, stopIndex = stopIndex }
    end
  end
  self:ShowPendingPrompt()
end

function Tracker:Initialize()
  local frame = CreateFrame("Frame")
  frame:RegisterEvent("PLAYER_ENTERING_WORLD")
  frame:RegisterEvent("ZONE_CHANGED_NEW_AREA")
  frame:RegisterEvent("ZONE_CHANGED")
  frame:RegisterEvent("PLAYER_REGEN_DISABLED")
  frame:RegisterEvent("PLAYER_REGEN_ENABLED")
  frame:SetScript("OnEvent", function(_, event)
    if event == "PLAYER_REGEN_DISABLED" then
      if WoWCosmos.db and WoWCosmos.db.hideToastInCombat then Tracker:HidePrompt() end
    elseif event == "PLAYER_REGEN_ENABLED" then
      Tracker:EvaluateLocation()
    elseif C_Timer and C_Timer.After then
      C_Timer.After(1.0, function() Tracker:EvaluateLocation() end)
    else
      Tracker:EvaluateLocation()
    end
  end)
  WoWCosmos:On("AUDIO_STATE_CHANGED", function()
    if WoWCosmos.Audio and WoWCosmos.Audio:IsPlaying() then
      Tracker:HidePrompt()
    elseif Tracker.pendingPrompt then
      Tracker:EvaluateLocation()
    end
  end)
end
