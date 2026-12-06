-- WoWCosmos Main Atlas, Lore Codex & Audio Tour Player UI
-- Works across Retail (Midnight 12.x / TWW 11.x) and Classic clients.

local _, NS = ...
local WoWCosmos = NS.Addon

local UI = {
  frame = nil,
  minimapBtn = nil,
  copyDialog = nil,
  activeTab = "tours",
  selectedCategory = "all",
  tourSearch = "",
  loreSearch = "",
  selectedTourId = nil,
  selectedStopIndex = 1,
  selectedPlaceId = nil,
  sortedLoreIds = {},
}

WoWCosmos.UI = UI

local BACKDROP_TEMPLATE = BackdropTemplateMixin and "BackdropTemplate" or nil

local CATEGORIES = {
  { id = "all", label = "All" },
  { id = "expansion-story", label = "Expansions" },
  { id = "character-saga", label = "Characters" },
  { id = "world-chronicle", label = "Worlds" },
  { id = "raid-chronicle", label = "Raids" },
}

local function FormatTime(seconds)
  local s = math.max(0, math.floor(seconds or 0))
  local m = math.floor(s / 60)
  local rem = s - (m * 60)
  return string.format("%d:%02d", m, rem)
end

local function ApplyDarkBackdrop(frame, borderAlpha)
  if frame.SetBackdrop then
    frame:SetBackdrop({
      bgFile = "Interface\\DialogFrame\\UI-DialogBox-Background-Dark",
      edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
      tile = true,
      tileSize = 16,
      edgeSize = 14,
      insets = { left = 4, right = 4, top = 4, bottom = 4 },
    })
    frame:SetBackdropColor(0.05, 0.07, 0.12, 0.96)
    frame:SetBackdropBorderColor(0.83, 0.69, 0.22, borderAlpha or 0.92)
  end
end

local function ApplyPanelBackdrop(frame)
  if frame.SetBackdrop then
    frame:SetBackdrop({
      bgFile = "Interface\\Buttons\\WHITE8x8",
      edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
      tile = false,
      edgeSize = 12,
      insets = { left = 3, right = 3, top = 3, bottom = 3 },
    })
    frame:SetBackdropColor(0.08, 0.10, 0.16, 0.88)
    frame:SetBackdropBorderColor(0.32, 0.37, 0.48, 0.75)
  end
end

function UI:ShowCopyLink(url, caption)
  if not self.copyDialog then
    local d = CreateFrame("Frame", "WoWCosmosCopyDialog", UIParent, BACKDROP_TEMPLATE)
    d:SetSize(460, 134)
    d:SetPoint("CENTER")
    d:SetFrameStrata("FULLSCREEN_DIALOG")
    d:EnableMouse(true)
    d:SetMovable(true)
    d:RegisterForDrag("LeftButton")
    d:SetScript("OnDragStart", d.StartMoving)
    d:SetScript("OnDragStop", d.StopMovingOrSizing)
    ApplyDarkBackdrop(d, 0.98)

    local title = d:CreateFontString(nil, "OVERLAY", "GameFontNormal")
    title:SetPoint("TOPLEFT", d, "TOPLEFT", 16, -14)
    title:SetText("|cFFD4AF37WoWCosmos Web Link|r")

    local desc = d:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    desc:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -6)
    desc:SetPoint("RIGHT", d, "RIGHT", -16, 0)
    desc:SetJustifyH("LEFT")
    d.desc = desc

    local editBox = CreateFrame("EditBox", nil, d, "InputBoxTemplate")
    editBox:SetSize(420, 26)
    editBox:SetPoint("TOPLEFT", desc, "BOTTOMLEFT", 4, -12)
    editBox:SetAutoFocus(true)
    editBox:SetScript("OnEscapePressed", function() d:Hide() end)
    editBox:SetScript("OnEnterPressed", function() d:Hide() end)
    d.editBox = editBox

    local hint = d:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
    hint:SetPoint("BOTTOMLEFT", d, "BOTTOMLEFT", 16, 14)
    hint:SetText("Press Ctrl+C (Cmd+C on Mac) to copy, then paste into your browser.")

    local closeBtn = CreateFrame("Button", nil, d, "UIPanelButtonTemplate")
    closeBtn:SetSize(74, 22)
    closeBtn:SetPoint("BOTTOMRIGHT", d, "BOTTOMRIGHT", -14, 10)
    closeBtn:SetText("Close")
    closeBtn:SetScript("OnClick", function() d:Hide() end)

    self.copyDialog = d
  end

  self.copyDialog.desc:SetText(caption or "Copy this link to open on wowcosmos.com:")
  self.copyDialog.editBox:SetText(url or "https://wowcosmos.com/")
  self.copyDialog:Show()
  self.copyDialog.editBox:HighlightText()
  self.copyDialog.editBox:SetFocus()
end

function UI:BuildSortedLoreList()
  local ids = {}
  for id in pairs(WoWCosmos.Data.Lore) do
    table.insert(ids, id)
  end
  table.sort(ids, function(a, b)
    local na = (WoWCosmos.Data.Lore[a] and WoWCosmos.Data.Lore[a].name) or a
    local nb = (WoWCosmos.Data.Lore[b] and WoWCosmos.Data.Lore[b].name) or b
    return string.lower(na) < string.lower(nb)
  end)
  self.sortedLoreIds = ids
end

function UI:UpdateMinimapPosition()
  if not self.minimapBtn or not Minimap then return end
  local angle = math.rad((WoWCosmos.db and WoWCosmos.db.minimapAngle) or 225)
  local radius = (Minimap:GetWidth() / 2) + 8
  local x = math.cos(angle) * radius
  local y = math.sin(angle) * radius
  self.minimapBtn:ClearAllPoints()
  self.minimapBtn:SetPoint("CENTER", Minimap, "CENTER", x, y)
end

function UI:UpdateMinimapVisibility()
  if not self.minimapBtn then return end
  if WoWCosmos.db and WoWCosmos.db.showMinimapButton == false then
    self.minimapBtn:Hide()
  else
    self.minimapBtn:Show()
  end
end

function UI:CreateMinimapButton()
  if not Minimap then return end
  local btn = CreateFrame("Button", "WoWCosmosMinimapButton", Minimap)
  btn:SetSize(32, 32)
  btn:SetFrameStrata("MEDIUM")
  btn:SetFrameLevel(8)
  btn:SetHighlightTexture("Interface\\Minimap\\UI-Minimap-ZoomButton-Highlight")

  local bg = btn:CreateTexture(nil, "BACKGROUND")
  bg:SetSize(22, 22)
  bg:SetPoint("CENTER")
  bg:SetTexture("Interface\\AddOns\\WoWCosmos\\Media\\WoWCosmosIcon")

  local border = btn:CreateTexture(nil, "OVERLAY")
  border:SetSize(52, 52)
  border:SetPoint("TOPLEFT")
  border:SetTexture("Interface\\Minimap\\MiniMap-TrackingBorder")

  btn:RegisterForClicks("LeftButtonUp", "RightButtonUp")
  btn:RegisterForDrag("LeftButton")

  btn:SetScript("OnDragStart", function(selfBtn)
    selfBtn:SetScript("OnUpdate", function()
      local mx, my = Minimap:GetCenter()
      local cx, cy = GetCursorPosition()
      local scale = Minimap:GetEffectiveScale()
      cx, cy = cx / scale, cy / scale
      local deg = math.deg(math.atan2(cy - my, cx - mx))
      if WoWCosmos.db then
        WoWCosmos.db.minimapAngle = deg
      end
      UI:UpdateMinimapPosition()
    end)
  end)

  btn:SetScript("OnDragStop", function(selfBtn)
    selfBtn:SetScript("OnUpdate", nil)
  end)

  btn:SetScript("OnClick", function(_, mouseButton)
    if mouseButton == "RightButton" then
      if WoWCosmos.Audio:IsPlaying() then
        WoWCosmos.Audio:Stop()
      else
        WoWCosmos:PlayTourForCurrentLocation()
      end
    else
      UI:Toggle()
    end
  end)

  btn:SetScript("OnEnter", function(selfBtn)
    GameTooltip:SetOwner(selfBtn, "ANCHOR_LEFT")
    GameTooltip:AddLine("|cFFD4AF37WoWCosmos|r  |cFF94A3B8v" .. WoWCosmos.version .. "|r")
    local placeId, displayName = WoWCosmos.MapLookup:GetCurrentPlaceId()
    if placeId then
      local tours = WoWCosmos.MapLookup:GetToursForPlace(placeId)
      GameTooltip:AddLine("Current Zone: |cFFFFFFFF" .. tostring(displayName or placeId) .. "|r (" .. tostring(#tours) .. " tour(s))", 0.78, 0.85, 0.95)
    end
    if WoWCosmos.Audio:IsPlaying() then
      local stop = WoWCosmos.Audio:GetCurrentStop()
      GameTooltip:AddLine("Playing: |cFF86EFAC" .. (stop and stop.title or "Audio Tour") .. "|r")
    end
    GameTooltip:AddLine(" ")
    GameTooltip:AddLine("Left-Click: Open Atlas & Audio Tours", 1, 0.82, 0)
    GameTooltip:AddLine("Right-Click: Play / Stop current zone tour", 0.7, 0.9, 1)
    GameTooltip:AddLine("Drag: Move icon around minimap", 0.6, 0.65, 0.72)
    GameTooltip:Show()
  end)

  btn:SetScript("OnLeave", function()
    GameTooltip:Hide()
  end)

  self.minimapBtn = btn
  self:UpdateMinimapPosition()
  self:UpdateMinimapVisibility()
end

-- =========================================================================
-- Tours Tab
-- =========================================================================
function UI:CreateToursTab(parent)
  local panel = CreateFrame("Frame", nil, parent)
  panel:SetAllPoints()

  -- Category filter bar
  local catButtons = {}
  local prevBtn = nil
  for i = 1, #CATEGORIES do
    local cat = CATEGORIES[i]
    local b = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
    b:SetSize(88, 22)
    if prevBtn then
      b:SetPoint("LEFT", prevBtn, "RIGHT", 6, 0)
    else
      b:SetPoint("TOPLEFT", panel, "TOPLEFT", 4, -2)
    end
    b:SetText(cat.label)
    b.catId = cat.id
    b:SetScript("OnClick", function()
      UI.selectedCategory = cat.id
      UI:RefreshToursList()
    end)
    catButtons[i] = b
    prevBtn = b
  end
  panel.catButtons = catButtons

  -- Search box
  local search = CreateFrame("EditBox", nil, panel, "InputBoxTemplate")
  search:SetSize(230, 22)
  search:SetPoint("TOPRIGHT", panel, "TOPRIGHT", -6, -2)
  search:SetAutoFocus(false)
  search:SetScript("OnTextChanged", function(selfBox)
    UI.tourSearch = string.lower(selfBox:GetText() or "")
    UI:RefreshToursList()
  end)
  search:SetScript("OnEscapePressed", function(selfBox) selfBox:ClearFocus() end)
  panel.search = search

  local searchLabel = panel:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  searchLabel:SetPoint("RIGHT", search, "LEFT", -8, 0)
  searchLabel:SetText("Search:")

  -- Left column: Scrollable Tours List
  local listBox = CreateFrame("Frame", nil, panel, BACKDROP_TEMPLATE)
  listBox:SetPoint("TOPLEFT", panel, "TOPLEFT", 2, -32)
  listBox:SetPoint("BOTTOMLEFT", panel, "BOTTOMLEFT", 2, 4)
  listBox:SetWidth(290)
  ApplyPanelBackdrop(listBox)

  local listScroll = CreateFrame("ScrollFrame", "WoWCosmosToursScroll", listBox, "UIPanelScrollFrameTemplate")
  listScroll:SetPoint("TOPLEFT", listBox, "TOPLEFT", 6, -6)
  listScroll:SetPoint("BOTTOMRIGHT", listBox, "BOTTOMRIGHT", -28, 6)

  local listChild = CreateFrame("Frame", nil, listScroll)
  listChild:SetWidth(252)
  listChild:SetHeight(400)
  listScroll:SetScrollChild(listChild)
  panel.listChild = listChild
  panel.listScroll = listScroll
  panel.listRows = {}

  -- Right column: Active Tour Detail + Audio Player
  local detailBox = CreateFrame("Frame", nil, panel, BACKDROP_TEMPLATE)
  detailBox:SetPoint("TOPLEFT", listBox, "TOPRIGHT", 8, 0)
  detailBox:SetPoint("BOTTOMRIGHT", panel, "BOTTOMRIGHT", -2, 4)
  ApplyPanelBackdrop(detailBox)
  panel.detailBox = detailBox

  local tourTitle = detailBox:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  tourTitle:SetPoint("TOPLEFT", detailBox, "TOPLEFT", 14, -12)
  tourTitle:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  tourTitle:SetJustifyH("LEFT")
  tourTitle:SetTextColor(0.95, 0.84, 0.45)
  panel.tourTitle = tourTitle

  local tourMeta = detailBox:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  tourMeta:SetPoint("TOPLEFT", tourTitle, "BOTTOMLEFT", 0, -4)
  tourMeta:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  tourMeta:SetJustifyH("LEFT")
  tourMeta:SetTextColor(0.66, 0.74, 0.86)
  panel.tourMeta = tourMeta

  -- Player control bar
  local controls = CreateFrame("Frame", nil, detailBox)
  controls:SetHeight(32)
  controls:SetPoint("TOPLEFT", tourMeta, "BOTTOMLEFT", 0, -10)
  controls:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)

  local playBtn = CreateFrame("Button", nil, controls, "UIPanelButtonTemplate")
  playBtn:SetSize(96, 24)
  playBtn:SetPoint("LEFT", controls, "LEFT", 0, 0)
  playBtn:SetText("Play Chapter")
  playBtn:SetScript("OnClick", function()
    if UI.selectedTourId then
      if WoWCosmos.Audio:IsPlaying()
        and WoWCosmos.Audio.currentTourId == UI.selectedTourId
        and WoWCosmos.Audio.currentStopIndex == UI.selectedStopIndex then
        WoWCosmos.Audio:Stop()
      else
        WoWCosmos.Audio:Play(UI.selectedTourId, UI.selectedStopIndex)
      end
    end
  end)
  panel.playBtn = playBtn

  local prevBtn = CreateFrame("Button", nil, controls, "UIPanelButtonTemplate")
  prevBtn:SetSize(64, 24)
  prevBtn:SetPoint("LEFT", playBtn, "RIGHT", 6, 0)
  prevBtn:SetText("Prev")
  prevBtn:SetScript("OnClick", function()
    if UI.selectedTourId then
      UI.selectedStopIndex = math.max(1, (UI.selectedStopIndex or 1) - 1)
      WoWCosmos.Audio:Play(UI.selectedTourId, UI.selectedStopIndex)
      UI:RefreshTourDetail()
    end
  end)

  local nextBtn = CreateFrame("Button", nil, controls, "UIPanelButtonTemplate")
  nextBtn:SetSize(64, 24)
  nextBtn:SetPoint("LEFT", prevBtn, "RIGHT", 6, 0)
  nextBtn:SetText("Next")
  nextBtn:SetScript("OnClick", function()
    local tour = UI.selectedTourId and WoWCosmos.Data.TourById[UI.selectedTourId]
    if tour and tour.stops then
      UI.selectedStopIndex = math.min(#tour.stops, (UI.selectedStopIndex or 1) + 1)
      WoWCosmos.Audio:Play(UI.selectedTourId, UI.selectedStopIndex)
      UI:RefreshTourDetail()
    end
  end)

  local webBtn = CreateFrame("Button", nil, controls, "UIPanelButtonTemplate")
  webBtn:SetSize(102, 24)
  webBtn:SetPoint("RIGHT", controls, "RIGHT", 0, 0)
  webBtn:SetText("Web Tour URL")
  webBtn:SetScript("OnClick", function()
    local slug = UI.selectedTourId or ""
    UI:ShowCopyLink("https://wowcosmos.com/tours/" .. slug .. "/", "Open this tour with animated 3D visuals on wowcosmos.com:")
  end)

  -- Progress bar
  local bar = CreateFrame("StatusBar", nil, detailBox)
  bar:SetHeight(14)
  bar:SetPoint("TOPLEFT", controls, "BOTTOMLEFT", 0, -6)
  bar:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  bar:SetStatusBarTexture("Interface\\TargetingFrame\\UI-StatusBar")
  bar:SetStatusBarColor(0.83, 0.69, 0.22, 0.95)
  bar:SetMinMaxValues(0, 1)
  bar:SetValue(0)
  local barBg = bar:CreateTexture(nil, "BACKGROUND")
  barBg:SetAllPoints()
  barBg:SetColorTexture(0.12, 0.16, 0.24, 0.9)
  local barText = bar:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  barText:SetPoint("CENTER")
  barText:SetText("Ready")
  panel.progressBar = bar
  panel.progressText = barText

  -- Live Subtitle / Pack Status Banner
  local subBox = CreateFrame("Frame", nil, detailBox, BACKDROP_TEMPLATE)
  subBox:SetHeight(64)
  subBox:SetPoint("TOPLEFT", bar, "BOTTOMLEFT", 0, -8)
  subBox:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  ApplyPanelBackdrop(subBox)

  local subText = subBox:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  subText:SetPoint("TOPLEFT", subBox, "TOPLEFT", 10, -8)
  subText:SetPoint("BOTTOMRIGHT", subBox, "BOTTOMRIGHT", -10, 8)
  subText:SetJustifyH("LEFT")
  subText:SetJustifyV("MIDDLE")
  subText:SetWordWrap(true)
  subText:SetTextColor(0.98, 0.94, 0.80)
  panel.subtitleText = subText

  -- Chapters + Transcript Scroll Area
  local contentScroll = CreateFrame("ScrollFrame", "WoWCosmosTourContentScroll", detailBox, "UIPanelScrollFrameTemplate")
  contentScroll:SetPoint("TOPLEFT", subBox, "BOTTOMLEFT", 0, -10)
  contentScroll:SetPoint("BOTTOMRIGHT", detailBox, "BOTTOMRIGHT", -32, 10)

  local contentChild = CreateFrame("Frame", nil, contentScroll)
  contentChild:SetWidth(420)
  contentChild:SetHeight(420)
  contentScroll:SetScrollChild(contentChild)
  panel.contentScroll = contentScroll
  panel.contentChild = contentChild
  panel.chapterButtons = {}

  local narrationHeader = contentChild:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  narrationHeader:SetPoint("TOPLEFT", contentChild, "TOPLEFT", 2, -2)
  narrationHeader:SetTextColor(0.85, 0.72, 0.30)
  panel.narrationHeader = narrationHeader

  local narrationBody = contentChild:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  narrationBody:SetPoint("TOPLEFT", narrationHeader, "BOTTOMLEFT", 0, -6)
  narrationBody:SetWidth(408)
  narrationBody:SetJustifyH("LEFT")
  narrationBody:SetSpacing(3)
  narrationBody:SetWordWrap(true)
  panel.narrationBody = narrationBody

  local chaptersHeader = contentChild:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  chaptersHeader:SetPoint("TOPLEFT", narrationBody, "BOTTOMLEFT", 0, -14)
  chaptersHeader:SetText("|cFFD4AF37Tour Chapters|r")
  panel.chaptersHeader = chaptersHeader

  self.toursPanel = panel
  return panel
end

function UI:RefreshToursList()
  local panel = self.toursPanel
  if not panel then return end

  for i = 1, #panel.catButtons do
    local b = panel.catButtons[i]
    if b.catId == self.selectedCategory then
      b:Disable()
    else
      b:Enable()
    end
  end

  local filtered = {}
  local q = self.tourSearch or ""
  for i = 1, #WoWCosmos.Data.Tours do
    local tour = WoWCosmos.Data.Tours[i]
    local catOk = (self.selectedCategory == "all") or (tour.category == self.selectedCategory)
    local searchOk = (q == "")
      or string.find(string.lower(tour.title or ""), q, 1, true)
      or string.find(string.lower(tour.regionLabel or ""), q, 1, true)
      or string.find(string.lower(tour.summary or ""), q, 1, true)
    if catOk and searchOk then
      table.insert(filtered, tour)
    end
  end

  if not self.selectedTourId and filtered[1] then
    self.selectedTourId = filtered[1].id
    self.selectedStopIndex = 1
  end

  for i = 1, #panel.listRows do
    panel.listRows[i]:Hide()
  end

  local y = -2
  for i = 1, #filtered do
    local tour = filtered[i]
    local row = panel.listRows[i]
    if not row then
      row = CreateFrame("Button", nil, panel.listChild)
      row:SetSize(248, 42)
      row:SetHighlightTexture("Interface\\QuestFrame\\UI-QuestTitleHighlight", "ADD")

      local bg = row:CreateTexture(nil, "BACKGROUND")
      bg:SetAllPoints()
      row.bg = bg

      local label = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      label:SetPoint("TOPLEFT", row, "TOPLEFT", 8, -5)
      label:SetPoint("RIGHT", row, "RIGHT", -8, 0)
      label:SetJustifyH("LEFT")
      label:SetWordWrap(false)
      row.label = label

      local sub = row:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
      sub:SetPoint("TOPLEFT", label, "BOTTOMLEFT", 0, -2)
      sub:SetPoint("RIGHT", row, "RIGHT", -8, 0)
      sub:SetJustifyH("LEFT")
      sub:SetWordWrap(false)
      row.sub = sub

      panel.listRows[i] = row
    end

    row:ClearAllPoints()
    row:SetPoint("TOPLEFT", panel.listChild, "TOPLEFT", 0, y)
    y = y - 44

    local isSelected = (tour.id == self.selectedTourId)
    if isSelected then
      row.bg:SetColorTexture(0.24, 0.20, 0.08, 0.82)
      row.label:SetTextColor(1, 0.88, 0.45)
    else
      row.bg:SetColorTexture(0.10, 0.13, 0.20, 0.45)
      row.label:SetTextColor(0.92, 0.94, 0.98)
    end

    row.label:SetText(tour.title or tour.id)
    row.sub:SetText(tour.durationLabel or (tostring(tour.stops and #tour.stops or 0) .. " chapters"))
    row:SetScript("OnClick", function()
      UI.selectedTourId = tour.id
      UI.selectedStopIndex = 1
      UI:RefreshToursList()
      UI:RefreshTourDetail()
    end)
    row:Show()
  end

  panel.listChild:SetHeight(math.max(360, -y + 12))
  self:RefreshTourDetail()
end

function UI:RefreshTourDetail()
  local panel = self.toursPanel
  if not panel then return end
  local tour = self.selectedTourId and WoWCosmos.Data.TourById[self.selectedTourId]
  if not tour then
    panel.tourTitle:SetText("Select a WoWCosmos Audio Tour")
    panel.tourMeta:SetText("")
    panel.narrationHeader:SetText("")
    panel.narrationBody:SetText("")
    panel.subtitleText:SetText("Choose any of the 106 narrated Warcraft tours from the list on the left.")
    return
  end

  local stops = tour.stops or {}
  local idx = math.max(1, math.min(self.selectedStopIndex or 1, math.max(1, #stops)))
  self.selectedStopIndex = idx
  local stop = stops[idx]

  panel.tourTitle:SetText(tour.title or tour.id)
  panel.tourMeta:SetText((tour.regionLabel or "") .. "  ·  " .. (tour.durationLabel or ""))

  local isThisPlaying = WoWCosmos.Audio:IsPlaying()
    and WoWCosmos.Audio.currentTourId == tour.id
    and WoWCosmos.Audio.currentStopIndex == idx

  panel.playBtn:SetText(isThisPlaying and "Stop" or "Play Chapter")

  if stop then
    panel.narrationHeader:SetText(string.format(
      "Chapter %d/%d — %s (%s)",
      idx,
      #stops,
      stop.title or "",
      stop.placeName or ""
    ))
    panel.narrationBody:SetText(stop.narration or tour.summary or "")
  else
    panel.narrationHeader:SetText("Summary")
    panel.narrationBody:SetText(tour.summary or "")
  end

  local pack = WoWCosmos:GetAudioPackForCategory(tour.category)
  if isThisPlaying then
    panel.subtitleText:SetText(WoWCosmos.Audio:GetActiveSubtitle())
  elseif not pack then
    local needed = (tour.category == "raid-chronicle") and "WoWCosmos_Audio_Raids" or "WoWCosmos_Audio_Chronicles"
    panel.subtitleText:SetText("|cFFFFD100Audio Pack Not Installed:|r Reading transcript mode active. Install |cFF7DD3FC" .. needed .. "|r for full voice narration.")
  else
    panel.subtitleText:SetText(tour.summary or "Press Play Chapter to begin narrated playback.")
  end

  -- Render chapter buttons
  for i = 1, #panel.chapterButtons do
    panel.chapterButtons[i]:Hide()
  end

  local anchor = panel.chaptersHeader
  local totalBtnHeight = 0
  for i = 1, #stops do
    local s = stops[i]
    local cb = panel.chapterButtons[i]
    if not cb then
      cb = CreateFrame("Button", nil, panel.contentChild)
      cb:SetSize(408, 24)
      cb:SetHighlightTexture("Interface\\QuestFrame\\UI-QuestTitleHighlight", "ADD")
      local bg = cb:CreateTexture(nil, "BACKGROUND")
      bg:SetAllPoints()
      cb.bg = bg
      local txt = cb:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      txt:SetPoint("LEFT", cb, "LEFT", 8, 0)
      txt:SetPoint("RIGHT", cb, "RIGHT", -8, 0)
      txt:SetJustifyH("LEFT")
      cb.txt = txt
      panel.chapterButtons[i] = cb
    end

    cb:ClearAllPoints()
    cb:SetPoint("TOPLEFT", anchor, "BOTTOMLEFT", 0, (i == 1) and -6 or -3)
    anchor = cb
    totalBtnHeight = totalBtnHeight + 27

    local done = WoWCosmos:IsChapterCompleted(tour.id, s.id)
    local prefix = done and "|cFF86EFAC[Done]|r " or string.format("|cFFD4AF37%d.|r ", i)
    cb.txt:SetText(prefix .. (s.title or s.id) .. (s.placeName and ("  |cFF94A3B8(" .. s.placeName .. ")|r") or ""))

    if i == idx then
      cb.bg:SetColorTexture(0.24, 0.20, 0.08, 0.85)
    else
      cb.bg:SetColorTexture(0.11, 0.14, 0.22, 0.5)
    end

    cb:SetScript("OnClick", function()
      UI.selectedStopIndex = i
      WoWCosmos.Audio:Play(tour.id, i)
      UI:RefreshTourDetail()
    end)
    cb:Show()
  end

  local bodyH = panel.narrationBody:GetStringHeight() or 120
  panel.contentChild:SetHeight(math.max(320, bodyH + totalBtnHeight + 70))
end

-- =========================================================================
-- Lore Codex Tab
-- =========================================================================
function UI:CreateLoreTab(parent)
  local panel = CreateFrame("Frame", nil, parent)
  panel:SetAllPoints()

  local search = CreateFrame("EditBox", nil, panel, "InputBoxTemplate")
  search:SetSize(276, 22)
  search:SetPoint("TOPLEFT", panel, "TOPLEFT", 10, -4)
  search:SetAutoFocus(false)
  search:SetScript("OnTextChanged", function(selfBox)
    UI.loreSearch = string.lower(selfBox:GetText() or "")
    UI:RefreshLoreList()
  end)
  search:SetScript("OnEscapePressed", function(selfBox) selfBox:ClearFocus() end)
  panel.search = search

  local countText = panel:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  countText:SetPoint("LEFT", search, "RIGHT", 12, 0)
  panel.countText = countText

  local listBox = CreateFrame("Frame", nil, panel, BACKDROP_TEMPLATE)
  listBox:SetPoint("TOPLEFT", panel, "TOPLEFT", 2, -32)
  listBox:SetPoint("BOTTOMLEFT", panel, "BOTTOMLEFT", 2, 4)
  listBox:SetWidth(270)
  ApplyPanelBackdrop(listBox)

  local listScroll = CreateFrame("ScrollFrame", "WoWCosmosLoreListScroll", listBox, "UIPanelScrollFrameTemplate")
  listScroll:SetPoint("TOPLEFT", listBox, "TOPLEFT", 6, -6)
  listScroll:SetPoint("BOTTOMRIGHT", listBox, "BOTTOMRIGHT", -28, 6)

  local listChild = CreateFrame("Frame", nil, listScroll)
  listChild:SetWidth(232)
  listChild:SetHeight(400)
  listScroll:SetScrollChild(listChild)
  panel.listChild = listChild
  panel.listRows = {}

  local detailBox = CreateFrame("Frame", nil, panel, BACKDROP_TEMPLATE)
  detailBox:SetPoint("TOPLEFT", listBox, "TOPRIGHT", 8, 0)
  detailBox:SetPoint("BOTTOMRIGHT", panel, "BOTTOMRIGHT", -2, 4)
  ApplyPanelBackdrop(detailBox)

  local placeTitle = detailBox:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  placeTitle:SetPoint("TOPLEFT", detailBox, "TOPLEFT", 14, -12)
  placeTitle:SetPoint("RIGHT", detailBox, "RIGHT", -130, 0)
  placeTitle:SetJustifyH("LEFT")
  placeTitle:SetTextColor(0.95, 0.84, 0.45)
  panel.placeTitle = placeTitle

  local webBtn = CreateFrame("Button", nil, detailBox, "UIPanelButtonTemplate")
  webBtn:SetSize(112, 22)
  webBtn:SetPoint("TOPRIGHT", detailBox, "TOPRIGHT", -12, -12)
  webBtn:SetText("3D Atlas URL")
  webBtn:SetScript("OnClick", function()
    local slug = UI.selectedPlaceId and ("#retail/" .. UI.selectedPlaceId) or ""
    UI:ShowCopyLink("https://wowcosmos.com/atlas/" .. slug, "Explore this destination on the interactive 3D WoWCosmos globe:")
  end)

  local tourBtn = CreateFrame("Button", nil, detailBox, "UIPanelButtonTemplate")
  tourBtn:SetHeight(24)
  tourBtn:SetPoint("TOPLEFT", placeTitle, "BOTTOMLEFT", 0, -8)
  tourBtn:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  tourBtn:SetText("Play Matching Audio Tour")
  tourBtn:SetScript("OnClick", function(selfBtn)
    if selfBtn.tourId then
      UI:OpenTour(selfBtn.tourId, selfBtn.stopIndex or 1, true)
    end
  end)
  panel.tourBtn = tourBtn

  local scroll = CreateFrame("ScrollFrame", "WoWCosmosLoreBodyScroll", detailBox, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", tourBtn, "BOTTOMLEFT", 0, -10)
  scroll:SetPoint("BOTTOMRIGHT", detailBox, "BOTTOMRIGHT", -32, 10)

  local child = CreateFrame("Frame", nil, scroll)
  child:SetWidth(432)
  child:SetHeight(400)
  scroll:SetScrollChild(child)
  panel.bodyScroll = scroll
  panel.bodyChild = child

  local bodyText = child:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  bodyText:SetPoint("TOPLEFT", child, "TOPLEFT", 2, -2)
  bodyText:SetWidth(424)
  bodyText:SetJustifyH("LEFT")
  bodyText:SetSpacing(3)
  bodyText:SetWordWrap(true)
  panel.bodyText = bodyText

  self.lorePanel = panel
  return panel
end

function UI:RefreshLoreList()
  local panel = self.lorePanel
  if not panel then return end
  if #self.sortedLoreIds == 0 then
    self:BuildSortedLoreList()
  end

  local q = self.loreSearch or ""
  local matches = {}
  for i = 1, #self.sortedLoreIds do
    local id = self.sortedLoreIds[i]
    local entry = WoWCosmos.Data.Lore[id]
    if entry then
      if q == ""
        or string.find(string.lower(entry.name or id), q, 1, true)
        or string.find(string.lower(id), q, 1, true) then
        table.insert(matches, id)
        if #matches >= 120 then break end
      end
    end
  end

  panel.countText:SetText(string.format("Showing %d of %d places", #matches, #self.sortedLoreIds))

  if not self.selectedPlaceId and matches[1] then
    self.selectedPlaceId = matches[1]
  end

  for i = 1, #panel.listRows do
    panel.listRows[i]:Hide()
  end

  local y = -2
  for i = 1, #matches do
    local id = matches[i]
    local entry = WoWCosmos.Data.Lore[id]
    local row = panel.listRows[i]
    if not row then
      row = CreateFrame("Button", nil, panel.listChild)
      row:SetSize(228, 24)
      row:SetHighlightTexture("Interface\\QuestFrame\\UI-QuestTitleHighlight", "ADD")
      local bg = row:CreateTexture(nil, "BACKGROUND")
      bg:SetAllPoints()
      row.bg = bg
      local label = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      label:SetPoint("LEFT", row, "LEFT", 8, 0)
      label:SetPoint("RIGHT", row, "RIGHT", -8, 0)
      label:SetJustifyH("LEFT")
      label:SetWordWrap(false)
      row.label = label
      panel.listRows[i] = row
    end

    row:ClearAllPoints()
    row:SetPoint("TOPLEFT", panel.listChild, "TOPLEFT", 0, y)
    y = y - 26

    local visited = WoWCosmos.db and WoWCosmos.db.visitedPlaces[id]
    local marker = visited and "|cFF86EFAC* |r" or ""
    row.label:SetText(marker .. (entry.name or id))

    if id == self.selectedPlaceId then
      row.bg:SetColorTexture(0.24, 0.20, 0.08, 0.82)
    else
      row.bg:SetColorTexture(0.10, 0.13, 0.20, 0.42)
    end

    row:SetScript("OnClick", function()
      UI.selectedPlaceId = id
      UI:RefreshLoreList()
      UI:RefreshLoreDetail()
    end)
    row:Show()
  end

  panel.listChild:SetHeight(math.max(360, -y + 12))
  self:RefreshLoreDetail()
end

function UI:RefreshLoreDetail()
  local panel = self.lorePanel
  if not panel then return end
  local id = self.selectedPlaceId
  local entry = id and WoWCosmos.Data.Lore[id]
  if not entry then
    panel.placeTitle:SetText("Select a Destination")
    panel.bodyText:SetText("Search any Azeroth zone, capital, dungeon, raid, or distant cosmic world.")
    panel.tourBtn:Hide()
    return
  end

  panel.placeTitle:SetText(entry.name or id)

  local tours = WoWCosmos.MapLookup:GetToursForPlace(id)
  if #tours > 0 then
    panel.tourBtn:Show()
    panel.tourBtn:SetText("Play Audio Tour: " .. (tours[1].title or tours[1].id))
    panel.tourBtn.tourId = tours[1].id
    panel.tourBtn.stopIndex = 1
    if tours[1].stops then
      for i = 1, #tours[1].stops do
        if tours[1].stops[i].placeId == id then
          panel.tourBtn.stopIndex = i
          break
        end
      end
    end
  else
    panel.tourBtn:Hide()
    panel.tourBtn.tourId = nil
  end

  local lines = {}
  if entry.lead and entry.lead ~= "" then
    table.insert(lines, "|cFFFFE6A7" .. entry.lead .. "|r")
  end
  if entry.note and entry.note ~= "" then
    table.insert(lines, "\n" .. entry.note)
  end
  if entry.sections then
    for i = 1, #entry.sections do
      local sec = entry.sections[i]
      if sec.heading then
        table.insert(lines, "\n|cFFD4AF37" .. sec.heading .. "|r")
      end
      if sec.paragraphs then
        for j = 1, #sec.paragraphs do
          table.insert(lines, sec.paragraphs[j])
        end
      end
    end
  end
  if entry.nearby and #entry.nearby > 0 then
    local names = {}
    for i = 1, #entry.nearby do
      local nid = entry.nearby[i]
      local nEntry = WoWCosmos.Data.Lore[nid]
      table.insert(names, (nEntry and nEntry.name) or nid)
    end
    table.insert(lines, "\n|cFF93C5FDConnected Destinations:|r " .. table.concat(names, " · "))
  end
  if entry.books and #entry.books > 0 then
    table.insert(lines, "\n|cFF7DD3FCWarcraft Lore Library References:|r")
    for i = 1, #entry.books do
      local bk = entry.books[i]
      table.insert(lines, "• |cFFFFFFFF" .. (bk.title or bk.id) .. "|r — " .. (bk.note or ""))
    end
  end

  panel.bodyText:SetText(table.concat(lines, "\n"))
  local h = panel.bodyText:GetStringHeight() or 240
  panel.bodyChild:SetHeight(math.max(320, h + 28))
  panel.bodyScroll:SetVerticalScroll(0)
end

-- =========================================================================
-- Here & Now Tab
-- =========================================================================
function UI:CreateHereTab(parent)
  local panel = CreateFrame("Frame", nil, parent, BACKDROP_TEMPLATE)
  panel:SetAllPoints()
  ApplyPanelBackdrop(panel)

  local zoneHeading = panel:CreateFontString(nil, "OVERLAY", "GameFontNormalHuge")
  zoneHeading:SetPoint("TOPLEFT", panel, "TOPLEFT", 18, -18)
  zoneHeading:SetTextColor(0.95, 0.84, 0.45)
  panel.zoneHeading = zoneHeading

  local progressLine = panel:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  progressLine:SetPoint("TOPLEFT", zoneHeading, "BOTTOMLEFT", 0, -8)
  progressLine:SetTextColor(0.66, 0.82, 0.96)
  panel.progressLine = progressLine

  local summary = panel:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  summary:SetPoint("TOPLEFT", progressLine, "BOTTOMLEFT", 0, -14)
  summary:SetPoint("RIGHT", panel, "RIGHT", -18, 0)
  summary:SetJustifyH("LEFT")
  summary:SetSpacing(4)
  summary:SetWordWrap(true)
  panel.summary = summary

  local playHereBtn = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
  playHereBtn:SetSize(220, 28)
  playHereBtn:SetPoint("TOPLEFT", summary, "BOTTOMLEFT", 0, -18)
  playHereBtn:SetText("Play Audio Tour for This Zone")
  playHereBtn:SetScript("OnClick", function()
    WoWCosmos:PlayTourForCurrentLocation()
  end)
  panel.playHereBtn = playHereBtn

  local openLoreBtn = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
  openLoreBtn:SetSize(180, 28)
  openLoreBtn:SetPoint("LEFT", playHereBtn, "RIGHT", 10, 0)
  openLoreBtn:SetText("Open Full Lore Dossier")
  openLoreBtn:SetScript("OnClick", function()
    local pid = WoWCosmos.MapLookup:GetCurrentPlaceId()
    if pid then
      UI:OpenLore(pid)
    else
      UI:SelectTab("lore")
    end
  end)

  local refreshBtn = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
  refreshBtn:SetSize(110, 28)
  refreshBtn:SetPoint("LEFT", openLoreBtn, "RIGHT", 10, 0)
  refreshBtn:SetText("Refresh")
  refreshBtn:SetScript("OnClick", function()
    UI:RefreshHereTab()
  end)

  self.herePanel = panel
  return panel
end

function UI:RefreshHereTab()
  local panel = self.herePanel
  if not panel then return end
  local placeId, displayName = WoWCosmos.MapLookup:GetCurrentPlaceId()
  local entry = placeId and WoWCosmos.Data.Lore[placeId]
  local tours = placeId and WoWCosmos.MapLookup:GetToursForPlace(placeId) or {}

  local visitedCount = WoWCosmos:CountTable(WoWCosmos.db and WoWCosmos.db.visitedPlaces)
  local totalLore = (WoWCosmos.Data.Stats and WoWCosmos.Data.Stats.loreCount) or #self.sortedLoreIds
  local completedChapters = WoWCosmos:CountTable(WoWCosmos.db and WoWCosmos.db.completedChapters)
  local totalStops = (WoWCosmos.Data.Stats and WoWCosmos.Data.Stats.stopCount) or 608

  panel.zoneHeading:SetText((entry and entry.name) or displayName or "Exploring Azeroth")
  panel.progressLine:SetText(string.format(
    "Atlas Discoveries: %d / %d places   ·   Tour Chapters Completed: %d / %d",
    visitedCount, totalLore, completedChapters, totalStops
  ))

  if entry then
    local extra = (#tours > 0)
      and ("\n\n|cFFD4AF37Matching Audio Tours (" .. #tours .. "):|r " .. tours[1].title)
      or "\n\nNo direct audio tour chapter starts here — explore the Audio Tours tab for 106 narrated journeys."
    panel.summary:SetText((entry.lead or "") .. (entry.note and ("\n\n" .. entry.note) or "") .. extra)
  else
    panel.summary:SetText("Step into any Azeroth zone, capital city, dungeon, or raid to automatically sync your WoWCosmos lore dossier and narrated audio tours.")
  end
end

-- =========================================================================
-- Settings & Audio Packs Tab
-- =========================================================================
local function CreateCheckbox(parent, label, yOffset, getter, setter)
  local cb = CreateFrame("CheckButton", nil, parent, "UICheckButtonTemplate")
  cb:SetPoint("TOPLEFT", parent, "TOPLEFT", 18, yOffset)
  cb.text = cb.text or cb:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  cb.text:SetPoint("LEFT", cb, "RIGHT", 4, 0)
  cb.text:SetText(label)
  cb:SetScript("OnShow", function(selfCb)
    selfCb:SetChecked(getter())
  end)
  cb:SetScript("OnClick", function(selfCb)
    setter(selfCb:GetChecked() and true or false)
  end)
  return cb
end

function UI:CreateSettingsTab(parent)
  local panel = CreateFrame("Frame", nil, parent, BACKDROP_TEMPLATE)
  panel:SetAllPoints()
  ApplyPanelBackdrop(panel)

  local title = panel:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  title:SetPoint("TOPLEFT", panel, "TOPLEFT", 18, -16)
  title:SetText("|cFFD4AF37Settings & Optional Audio Packs|r")

  local packStatus = panel:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  packStatus:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -10)
  packStatus:SetPoint("RIGHT", panel, "RIGHT", -18, 0)
  packStatus:SetJustifyH("LEFT")
  packStatus:SetSpacing(4)
  panel.packStatus = packStatus

  CreateCheckbox(panel, "Auto-prompt audio tour toast when entering a new zone or raid", -108,
    function() return WoWCosmos.db.autoPromptOnZone end,
    function(v) WoWCosmos.db.autoPromptOnZone = v end)

  CreateCheckbox(panel, "Auto-advance to the next chapter when narration finishes", -138,
    function() return WoWCosmos.db.autoAdvanceChapters end,
    function(v) WoWCosmos.db.autoAdvanceChapters = v end)

  CreateCheckbox(panel, "Hide tour notification toast while in combat", -168,
    function() return WoWCosmos.db.hideToastInCombat end,
    function(v) WoWCosmos.db.hideToastInCombat = v end)

  CreateCheckbox(panel, "Play optional atmospheric tour theme music bed on Music channel", -198,
    function() return WoWCosmos.db.playThemeBed end,
    function(v) WoWCosmos.db.playThemeBed = v end)

  CreateCheckbox(panel, "Show WoWCosmos minimap icon", -228,
    function() return WoWCosmos.db.showMinimapButton end,
    function(v)
      WoWCosmos.db.showMinimapButton = v
      UI:UpdateMinimapVisibility()
    end)

  CreateCheckbox(panel, "Show WoWCosmos Lore side drawer on the World Map", -258,
    function() return WoWCosmos.db.showWorldMapPanel end,
    function(v)
      WoWCosmos.db.showWorldMapPanel = v
      if WoWCosmos.WorldMap and WoWCosmos.WorldMap.drawer then
        WoWCosmos.WorldMap.drawer:SetShown(v)
      end
    end)

  -- Sound channel selector
  local chLabel = panel:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  chLabel:SetPoint("TOPLEFT", panel, "TOPLEFT", 18, -300)
  chLabel:SetText("Narration Audio Channel:")

  local channels = { "Dialog", "Master", "SFX" }
  local chButtons = {}
  for i = 1, #channels do
    local ch = channels[i]
    local b = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
    b:SetSize(84, 24)
    b:SetPoint("LEFT", chLabel, "RIGHT", 12 + ((i - 1) * 90), 0)
    b:SetText(ch)
    b.channelName = ch
    b:SetScript("OnClick", function()
      WoWCosmos.db.soundChannel = ch
      UI:RefreshSettingsTab()
      WoWCosmos:Print("Narration sound channel set to " .. ch .. ".")
    end)
    chButtons[i] = b
  end
  panel.chButtons = chButtons

  local getPacksBtn = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
  getPacksBtn:SetSize(230, 28)
  getPacksBtn:SetPoint("TOPLEFT", chLabel, "BOTTOMLEFT", 0, -24)
  getPacksBtn:SetText("Get Audio Packs (wowcosmos.com)")
  getPacksBtn:SetScript("OnClick", function()
    UI:ShowCopyLink("https://wowcosmos.com/addon/", "Download WoWCosmos_Audio_Chronicles & WoWCosmos_Audio_Raids:")
  end)

  local resetPromptsBtn = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
  resetPromptsBtn:SetSize(180, 28)
  resetPromptsBtn:SetPoint("LEFT", getPacksBtn, "RIGHT", 10, 0)
  resetPromptsBtn:SetText("Reset Dismissed Prompts")
  resetPromptsBtn:SetScript("OnClick", function()
    WoWCosmos.db.dismissedPrompts = {}
    WoWCosmos:Print("Cleared all dismissed zone tour prompts.")
  end)

  self.settingsPanel = panel
  return panel
end

function UI:RefreshSettingsTab()
  local panel = self.settingsPanel
  if not panel then return end
  local chronLoaded = WoWCosmos.audioPacks["chronicles"] ~= nil
  local raidsLoaded = WoWCosmos.audioPacks["raids"] ~= nil

  panel.packStatus:SetText(string.format(
    "• |cFFFFFFFFWoWCosmos_Audio_Chronicles|r (42 Expansion, Character & World Tours): %s\n"
    .. "• |cFFFFFFFFWoWCosmos_Audio_Raids|r (64 Raid Lore Tours — Classic to Midnight): %s",
    chronLoaded and "|cFF86EFACInstalled & Active|r" or "|cFFFCA5A5Not Installed (Transcript-only mode)|r",
    raidsLoaded and "|cFF86EFACInstalled & Active|r" or "|cFFFCA5A5Not Installed (Transcript-only mode)|r"
  ))

  for i = 1, #panel.chButtons do
    local b = panel.chButtons[i]
    if b.channelName == (WoWCosmos.db and WoWCosmos.db.soundChannel or "Dialog") then
      b:Disable()
    else
      b:Enable()
    end
  end
end

-- =========================================================================
-- Main Window Shell
-- =========================================================================
function UI:CreateMainWindow()
  local f = CreateFrame("Frame", "WoWCosmosMainFrame", UIParent, BACKDROP_TEMPLATE)
  f:SetSize(780, 540)
  f:SetPoint("CENTER")
  f:SetFrameStrata("HIGH")
  f:SetMovable(true)
  f:EnableMouse(true)
  f:SetClampedToScreen(true)
  f:RegisterForDrag("LeftButton")
  f:SetScript("OnDragStart", f.StartMoving)
  f:SetScript("OnDragStop", f.StopMovingOrSizing)
  f:Hide()
  ApplyDarkBackdrop(f, 0.96)

  -- Allow Escape key to close the window
  table.insert(UISpecialFrames, "WoWCosmosMainFrame")

  local logo = f:CreateTexture(nil, "ARTWORK")
  logo:SetSize(30, 30)
  logo:SetPoint("TOPLEFT", f, "TOPLEFT", 14, -10)
  logo:SetTexture("Interface\\AddOns\\WoWCosmos\\Media\\WoWCosmosIcon")

  local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  title:SetPoint("LEFT", logo, "RIGHT", 10, 1)
  title:SetText("|cFFD4AF37WoWCosmos|r  |cFF94A3B8Interactive Atlas, Lore Codex & Audio Tours|r")

  local closeBtn = CreateFrame("Button", nil, f, "UIPanelCloseButton")
  closeBtn:SetPoint("TOPRIGHT", f, "TOPRIGHT", -4, -4)

  -- Navigation Tabs
  local tabDefs = {
    { key = "tours", label = "Audio Tours" },
    { key = "lore", label = "Lore Codex" },
    { key = "here", label = "Here & Now" },
    { key = "settings", label = "Settings & Packs" },
  }
  f.tabButtons = {}
  local prevTab = nil
  for i = 1, #tabDefs do
    local td = tabDefs[i]
    local tb = CreateFrame("Button", nil, f, "UIPanelButtonTemplate")
    tb:SetSize(128, 24)
    if prevTab then
      tb:SetPoint("LEFT", prevTab, "RIGHT", 6, 0)
    else
      tb:SetPoint("TOPLEFT", f, "TOPLEFT", 14, -48)
    end
    tb:SetText(td.label)
    tb.tabKey = td.key
    tb:SetScript("OnClick", function()
      UI:SelectTab(td.key)
    end)
    f.tabButtons[i] = tb
    prevTab = tb
  end

  local webHeaderBtn = CreateFrame("Button", nil, f, "UIPanelButtonTemplate")
  webHeaderBtn:SetSize(134, 24)
  webHeaderBtn:SetPoint("TOPRIGHT", f, "TOPRIGHT", -14, -48)
  webHeaderBtn:SetText("wowcosmos.com")
  webHeaderBtn:SetScript("OnClick", function()
    UI:ShowCopyLink("https://wowcosmos.com/", "Open the full interactive 3D Warcraft Atlas & Model Viewer:")
  end)

  local body = CreateFrame("Frame", nil, f)
  body:SetPoint("TOPLEFT", f, "TOPLEFT", 12, -80)
  body:SetPoint("BOTTOMRIGHT", f, "BOTTOMRIGHT", -12, 12)
  f.body = body

  f.panels = {
    tours = self:CreateToursTab(body),
    lore = self:CreateLoreTab(body),
    here = self:CreateHereTab(body),
    settings = self:CreateSettingsTab(body),
  }

  self.frame = f
end

function UI:SelectTab(tabKey)
  self.activeTab = tabKey or "tours"
  if not self.frame then return end

  for k, p in pairs(self.frame.panels) do
    p:SetShown(k == self.activeTab)
  end
  for i = 1, #self.frame.tabButtons do
    local b = self.frame.tabButtons[i]
    if b.tabKey == self.activeTab then
      b:Disable()
    else
      b:Enable()
    end
  end

  if self.activeTab == "tours" then
    self:RefreshToursList()
  elseif self.activeTab == "lore" then
    self:RefreshLoreList()
  elseif self.activeTab == "here" then
    self:RefreshHereTab()
  elseif self.activeTab == "settings" then
    self:RefreshSettingsTab()
  end
end

function UI:Toggle(forceShow, tabKey)
  if not self.frame then
    self:CreateMainWindow()
  end
  if forceShow == true or not self.frame:IsShown() then
    self.frame:Show()
    self:SelectTab(tabKey or self.activeTab)
  else
    self.frame:Hide()
  end
end

function UI:OpenTour(tourId, stopIndex, autoPlay)
  self.selectedTourId = tourId
  self.selectedStopIndex = stopIndex or 1
  self:Toggle(true, "tours")
  if autoPlay then
    WoWCosmos.Audio:Play(tourId, stopIndex or 1)
  end
  self:RefreshToursList()
  self:RefreshTourDetail()
end

function UI:OpenLore(placeId)
  self.selectedPlaceId = placeId
  self:Toggle(true, "lore")
  self:RefreshLoreList()
  self:RefreshLoreDetail()
end

function UI:Initialize()
  self:BuildSortedLoreList()
  self:CreateMainWindow()
  self:CreateMinimapButton()

  WoWCosmos:On("AUDIO_STATE_CHANGED", function()
    if WoWCosmos.Audio.currentTourId then
      UI.selectedTourId = WoWCosmos.Audio.currentTourId
      UI.selectedStopIndex = WoWCosmos.Audio.currentStopIndex
    end
    if UI.frame and UI.frame:IsShown() and UI.activeTab == "tours" then
      UI:RefreshToursList()
      UI:RefreshTourDetail()
    end
    if UI.toursPanel and not WoWCosmos.Audio:IsPlaying() then
      UI.toursPanel.progressBar:SetValue(0)
      UI.toursPanel.progressText:SetText("Stopped")
    end
  end)

  WoWCosmos:On("AUDIO_TICK", function(elapsed, dur, ratio)
    if not UI.toursPanel then return end
    UI.toursPanel.progressBar:SetValue(ratio or 0)
    UI.toursPanel.progressText:SetText(FormatTime(elapsed) .. " / " .. FormatTime(dur))
    UI.toursPanel.subtitleText:SetText(WoWCosmos.Audio:GetActiveSubtitle())
  end)

  WoWCosmos:On("LOCATION_CHANGED", function()
    if UI.frame and UI.frame:IsShown() and UI.activeTab == "here" then
      UI:RefreshHereTab()
    end
  end)

  WoWCosmos:On("PACKS_CHANGED", function()
    if UI.frame and UI.frame:IsShown() and UI.activeTab == "settings" then
      UI:RefreshSettingsTab()
    end
  end)
end
