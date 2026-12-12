-- WoWCosmos Main Atlas, Lore Codex & Audio Tour Player UI
-- Works across Retail (Midnight 12.x / TWW 11.x) and Classic clients.

local _, NS = ...
local WoWCosmos = NS.Addon
local Skin = WoWCosmos.Skin

local UI = {
  frame = nil,
  minimapBtn = nil,
  copyDialog = nil,
  activeTab = "here",
  selectedCategory = "all",
  tourSearch = "",
  loreSearch = "",
  selectedTourId = nil,
  selectedStopIndex = 1,
  selectedPlaceId = nil,
  sortedLoreIds = {},
}

WoWCosmos.UI = UI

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

function UI:ShowCopyLink(url, caption)
  if not self.copyDialog then
    local d = CreateFrame("Frame", "WoWCosmosCopyDialog", UIParent)
    d:SetSize(460, 134)
    d:SetPoint("CENTER")
    d:SetFrameStrata("FULLSCREEN_DIALOG")
    d:EnableMouse(true)
    d:SetMovable(true)
    d:RegisterForDrag("LeftButton")
    d:SetScript("OnDragStart", d.StartMoving)
    d:SetScript("OnDragStop", d.StopMovingOrSizing)
    Skin.Panel(d)

    local title = d:CreateFontString(nil, "OVERLAY", "GameFontNormal")
    title:SetPoint("TOPLEFT", d, "TOPLEFT", 16, -14)
    title:SetText("|cFFD4AF37WoWCosmos Web Link|r")

    local desc = d:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    desc:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -6)
    desc:SetPoint("RIGHT", d, "RIGHT", -16, 0)
    desc:SetJustifyH("LEFT")
    d.desc = desc

    local editBox = Skin.EditBox(d)
    editBox:SetSize(420, 26)
    editBox:SetPoint("TOPLEFT", desc, "BOTTOMLEFT", 4, -12)
    editBox:SetAutoFocus(true)
    editBox:SetScript("OnEscapePressed", function() d:Hide() end)
    editBox:SetScript("OnEnterPressed", function() d:Hide() end)
    d.editBox = editBox

    local hint = d:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
    hint:SetPoint("BOTTOMLEFT", d, "BOTTOMLEFT", 16, 14)
    hint:SetText("Press Ctrl+C (Cmd+C on Mac) to copy, then paste into your browser.")

    local closeBtn = Skin.Button(d)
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
  bg:SetSize(30, 30)
  bg:SetPoint("CENTER")
  bg:SetTexture("Interface\\AddOns\\WoWCosmos\\Media\\WoWCosmosIcon")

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
    local b = Skin.Button(panel, nil, "tab")
    b:SetSize(88, 24)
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
  local search = Skin.EditBox(panel, "Search tours")
  search:SetSize(230, 22)
  search:SetPoint("TOPRIGHT", panel, "TOPRIGHT", -6, -2)
  search:SetAutoFocus(false)
  search:SetScript("OnTextChanged", function(selfBox)
    UI.tourSearch = string.lower(selfBox:GetText() or "")
    UI:RefreshToursList()
  end)
  search:SetScript("OnEscapePressed", function(selfBox) selfBox:ClearFocus() end)
  panel.search = search

  -- Left column: Scrollable Tours List
  local listBox = CreateFrame("Frame", nil, panel)
  listBox:SetPoint("TOPLEFT", panel, "TOPLEFT", 2, -32)
  listBox:SetPoint("BOTTOMLEFT", panel, "BOTTOMLEFT", 2, 4)
  listBox:SetWidth(290)
  Skin.Panel(listBox)

  local listScroll = Skin.Scroll(listBox, "WoWCosmosToursScroll")
  listScroll:SetPoint("TOPLEFT", listBox, "TOPLEFT", 6, -6)
  listScroll:SetPoint("BOTTOMRIGHT", listBox, "BOTTOMRIGHT", -28, 6)

  local listChild = CreateFrame("Frame", nil, listScroll)
  listChild:SetWidth(254)
  listChild:SetHeight(400)
  listScroll:SetScrollChild(listChild)
  panel.listChild = listChild
  panel.listScroll = listScroll
  panel.listRows = {}

  -- Right column: Active Tour Detail + Audio Player
  local detailBox = CreateFrame("Frame", nil, panel)
  detailBox:SetPoint("TOPLEFT", listBox, "TOPRIGHT", 8, 0)
  detailBox:SetPoint("BOTTOMRIGHT", panel, "BOTTOMRIGHT", -2, 4)
  Skin.Panel(detailBox)
  panel.detailBox = detailBox
  panel.cover = Skin.Banner(detailBox, 646, 154, 2, -2)

  local tourTitle = detailBox:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  tourTitle:SetPoint("BOTTOMLEFT", detailBox, "TOPLEFT", 14, -126)
  tourTitle:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  tourTitle:SetJustifyH("LEFT")
  Skin.Heading(tourTitle, 27)
  panel.tourTitle = tourTitle

  local tourMeta = detailBox:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  tourMeta:SetPoint("TOPLEFT", tourTitle, "BOTTOMLEFT", 0, -4)
  tourMeta:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  tourMeta:SetJustifyH("LEFT")
  tourMeta:SetTextColor(0.90, 0.80, 0.71)
  panel.tourMeta = tourMeta

  -- Player control bar
  local controls = CreateFrame("Frame", nil, detailBox)
  controls:SetHeight(32)
  controls:SetPoint("TOPLEFT", detailBox, "TOPLEFT", 14, -159)
  controls:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)

  local playBtn = Skin.Button(controls, nil, "primary")
  playBtn:SetSize(118, 26)
  playBtn:SetPoint("LEFT", controls, "LEFT", 0, 0)
  playBtn:SetText("Play Chapter")
  playBtn:SetScript("OnClick", function() UI:ActivateSelectedChapter() end)
  panel.playBtn = playBtn

  local prevBtn = Skin.Button(controls)
  prevBtn:SetSize(74, 26)
  prevBtn:SetPoint("LEFT", playBtn, "RIGHT", 6, 0)
  prevBtn:SetText("Previous")
  prevBtn:SetScript("OnClick", function()
    if UI.selectedTourId then
      UI.selectedStopIndex = math.max(1, (UI.selectedStopIndex or 1) - 1)
      WoWCosmos.Audio:Play(UI.selectedTourId, UI.selectedStopIndex)
      UI:RefreshTourDetail()
    end
  end)

  local nextBtn = Skin.Button(controls)
  nextBtn:SetSize(74, 26)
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

  local webBtn = Skin.Button(controls)
  webBtn:SetSize(128, 26)
  webBtn:SetPoint("RIGHT", controls, "RIGHT", 0, 0)
  webBtn:SetText("Copy Web Tour URL")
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
  bar:SetStatusBarColor(0.77, 0.48, 0.24, 1)
  bar:SetMinMaxValues(0, 1)
  bar:SetValue(0)
  local barBg = bar:CreateTexture(nil, "BACKGROUND")
  barBg:SetAllPoints()
  barBg:SetColorTexture(0.075, 0.14, 0.20, 1)
  local barText = bar:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  barText:SetPoint("CENTER")
  barText:SetText("Ready")
  panel.progressBar = bar
  panel.progressText = barText

  -- Live Subtitle / Pack Status Banner
  local subBox = CreateFrame("Frame", nil, detailBox)
  subBox:SetHeight(56)
  subBox:SetPoint("TOPLEFT", bar, "BOTTOMLEFT", 0, -8)
  subBox:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  Skin.Panel(subBox)

  local subText = subBox:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  subText:SetPoint("TOPLEFT", subBox, "TOPLEFT", 10, -8)
  subText:SetPoint("BOTTOMRIGHT", subBox, "BOTTOMRIGHT", -10, 8)
  subText:SetJustifyH("LEFT")
  subText:SetJustifyV("MIDDLE")
  subText:SetWordWrap(true)
  subText:SetTextColor(0.98, 0.94, 0.80)
  panel.subtitleText = subText

  -- Chapters + Transcript Scroll Area
  local contentScroll = Skin.Scroll(detailBox, "WoWCosmosTourContentScroll")
  contentScroll:SetPoint("TOPLEFT", subBox, "BOTTOMLEFT", 0, -10)
  contentScroll:SetPoint("BOTTOMRIGHT", detailBox, "BOTTOMRIGHT", -32, 10)

  local contentChild = CreateFrame("Frame", nil, contentScroll)
  contentChild:SetWidth(604)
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
  narrationBody:SetWidth(598)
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
      row = Skin.Row(panel.listChild, 254, 58)
      row.cover = Skin.Art(row)
      row.cover:SetPoint("LEFT", row, "LEFT", 4, 0)
      row.cover:SetSize(76, 50)

      local label = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      label:SetPoint("TOPLEFT", row, "TOPLEFT", 89, -9)
      label:SetPoint("RIGHT", row, "RIGHT", -8, 0)
      label:SetJustifyH("LEFT")
      label:SetMaxLines(2)
      row.label = label

      local sub = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
      sub:SetPoint("BOTTOMLEFT", row, "BOTTOMLEFT", 89, 7)
      sub:SetPoint("RIGHT", row, "RIGHT", -8, 0)
      sub:SetJustifyH("LEFT")
      sub:SetWordWrap(false)
      sub:SetTextColor(0.79, 0.68, 0.62)
      row.sub = sub

      panel.listRows[i] = row
    end

    row:ClearAllPoints()
    row:SetPoint("TOPLEFT", panel.listChild, "TOPLEFT", 0, y)
    y = y - 62

    local isSelected = (tour.id == self.selectedTourId)
    Skin.SelectRow(row, isSelected)
    Skin.Paint(row.cover, Skin.ForTour(tour.id), 76, 50)
    if isSelected then
      row.label:SetTextColor(1, 0.88, 0.65)
    else
      row.label:SetTextColor(0.95, 0.91, 0.88)
    end

    row.label:SetText(tour.title or tour.id)
    row.sub:SetText(tour.durationLabel or (tostring(tour.stops and #tour.stops or 0) .. " chapters"))
    row:SetScript("OnClick", function()
      UI.selectedTourId = tour.id
      UI.selectedStopIndex = 1
      panel.contentScroll:SetVerticalScroll(0)
      UI:RefreshToursList()
    end)
    row:Show()
  end

  panel.listChild:SetHeight(math.max(360, -y + 12))
  self:RefreshTourDetail()
end

local function HasChapterAudio(tour, stop)
  return stop and WoWCosmos.Audio:ResolveAudioFile(tour, stop.audioFile) ~= nil
end

function UI:ActivateSelectedChapter()
  local tour = WoWCosmos.Data.TourById[self.selectedTourId]
  local stop = tour and tour.stops and tour.stops[self.selectedStopIndex]
  if not stop then return end

  local audio = WoWCosmos.Audio
  if audio:IsPlaying() and audio.currentTourId == tour.id and audio.currentStopIndex == self.selectedStopIndex then
    audio:Stop()
  elseif HasChapterAudio(tour, stop) then
    audio:Play(tour.id, self.selectedStopIndex)
  else
    WoWCosmos:MarkChapterCompleted(tour.id, stop.id)
    self:RefreshTourDetail()
  end
end

function UI:RefreshTourDetail()
  local panel = self.toursPanel
  if not panel then return end
  local tour = self.selectedTourId and WoWCosmos.Data.TourById[self.selectedTourId]
  Skin.Paint(panel.cover, tour and Skin.ForTour(tour.id), 646, 154)
  if not tour then
    panel.tourTitle:SetText("Select a WoWCosmos Audio Tour")
    panel.tourMeta:SetText("")
    panel.narrationHeader:SetText("")
    panel.narrationBody:SetText("")
    panel.subtitleText:SetText("Choose a tour from the library to read or listen.")
    panel.playBtn:SetText("Play Chapter")
    panel.playBtn:SetEnabled(false)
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

  local action = HasChapterAudio(tour, stop) and "Play Chapter" or "Mark Read"
  panel.playBtn:SetText(isThisPlaying and "Stop" or action)
  panel.playBtn:SetEnabled(stop ~= nil)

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
  elseif stop and (not stop.audioFile or stop.audioFile == "") then
    panel.subtitleText:SetText("This chapter is a transcript.")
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
      cb = Skin.Row(panel.contentChild, 598, 24)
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

    Skin.SelectRow(cb, i == idx)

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

  local search = Skin.EditBox(panel, "Search destinations")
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

  local listBox = CreateFrame("Frame", nil, panel)
  listBox:SetPoint("TOPLEFT", panel, "TOPLEFT", 2, -32)
  listBox:SetPoint("BOTTOMLEFT", panel, "BOTTOMLEFT", 2, 4)
  listBox:SetWidth(290)
  Skin.Panel(listBox)

  local listScroll = Skin.Scroll(listBox, "WoWCosmosLoreListScroll")
  listScroll:SetPoint("TOPLEFT", listBox, "TOPLEFT", 6, -6)
  listScroll:SetPoint("BOTTOMRIGHT", listBox, "BOTTOMRIGHT", -28, 6)

  local listChild = CreateFrame("Frame", nil, listScroll)
  listChild:SetWidth(254)
  listChild:SetHeight(400)
  listScroll:SetScrollChild(listChild)
  panel.listChild = listChild
  panel.listRows = {}

  local detailBox = CreateFrame("Frame", nil, panel)
  detailBox:SetPoint("TOPLEFT", listBox, "TOPRIGHT", 8, 0)
  detailBox:SetPoint("BOTTOMRIGHT", panel, "BOTTOMRIGHT", -2, 4)
  Skin.Panel(detailBox)

  panel.cover = Skin.Banner(detailBox, 646, 184, 2, -2)

  local placeTitle = detailBox:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  placeTitle:SetPoint("BOTTOMLEFT", detailBox, "TOPLEFT", 14, -172)
  placeTitle:SetPoint("RIGHT", detailBox, "RIGHT", -130, 0)
  placeTitle:SetJustifyH("LEFT")
  Skin.Heading(placeTitle, 28)
  panel.placeTitle = placeTitle

  local webBtn = Skin.Button(detailBox)
  webBtn:SetSize(112, 22)
  webBtn:SetPoint("BOTTOMRIGHT", detailBox, "TOPRIGHT", -14, -171)
  webBtn:SetText("Copy 3D Atlas URL")
  webBtn:SetScript("OnClick", function()
    local slug = UI.selectedPlaceId and ("#retail/" .. UI.selectedPlaceId) or ""
    UI:ShowCopyLink("https://wowcosmos.com/atlas/" .. slug, "Explore this destination on the interactive 3D WoWCosmos globe:")
  end)

  local tourBtn = Skin.Button(detailBox, nil, "primary")
  tourBtn:SetHeight(26)
  tourBtn:SetPoint("TOPLEFT", detailBox, "TOPLEFT", 14, -194)
  tourBtn:SetPoint("RIGHT", detailBox, "RIGHT", -14, 0)
  tourBtn:SetText("Play Matching Audio Tour")
  tourBtn:SetScript("OnClick", function(selfBtn)
    if selfBtn.tourId then
      UI:OpenTour(selfBtn.tourId, selfBtn.stopIndex or 1, true)
    end
  end)
  panel.tourBtn = tourBtn

  local scroll = Skin.Scroll(detailBox, "WoWCosmosLoreBodyScroll")
  scroll:SetPoint("TOPLEFT", tourBtn, "BOTTOMLEFT", 0, -10)
  scroll:SetPoint("BOTTOMRIGHT", detailBox, "BOTTOMRIGHT", -32, 10)

  local child = CreateFrame("Frame", nil, scroll)
  child:SetWidth(604)
  child:SetHeight(400)
  scroll:SetScrollChild(child)
  panel.bodyScroll = scroll
  panel.bodyChild = child

  local bodyText = child:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  bodyText:SetPoint("TOPLEFT", child, "TOPLEFT", 2, -2)
  bodyText:SetWidth(598)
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
    local current = WoWCosmos.MapLookup:GetCurrentPlaceId()
    self.selectedPlaceId = current and WoWCosmos.Data.Lore[current] and current or matches[1]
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
      row = Skin.Row(panel.listChild, 254, 30)
      row.cover = Skin.Art(row)
      row.cover:SetPoint("LEFT", row, "LEFT", 4, 0)
      row.cover:SetSize(36, 24)
      local label = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      label:SetPoint("LEFT", row, "LEFT", 48, 0)
      label:SetPoint("RIGHT", row, "RIGHT", -8, 0)
      label:SetJustifyH("LEFT")
      label:SetWordWrap(false)
      row.label = label
      panel.listRows[i] = row
    end

    row:ClearAllPoints()
    row:SetPoint("TOPLEFT", panel.listChild, "TOPLEFT", 0, y)
    y = y - 33

    local visited = WoWCosmos.db and WoWCosmos.db.visitedPlaces[id]
    local marker = visited and "|cFF86EFAC* |r" or ""
    row.label:SetText(marker .. (entry.name or id))

    Skin.SelectRow(row, id == self.selectedPlaceId)
    Skin.Paint(row.cover, Skin.ForPlace(id), 36, 24)

    row:SetScript("OnClick", function()
      UI.selectedPlaceId = id
      UI:RefreshLoreList()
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
  Skin.Paint(panel.cover, Skin.ForPlace(id), 646, 184)
  if not entry then
    panel.placeTitle:SetText("Select a Destination")
    panel.bodyText:SetText("Search any Azeroth zone, capital, dungeon, raid, or distant cosmic world.")
    panel.tourBtn:Disable()
    return
  end

  panel.placeTitle:SetText(entry.name or id)

  local tours = WoWCosmos.MapLookup:GetToursForPlace(id)
  if #tours > 0 then
    panel.tourBtn:Enable()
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
    panel.tourBtn:SetText("No matching audio tour")
    panel.tourBtn:Disable()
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
local function CreateJournalMeter(parent, x, y)
  local label = parent:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  label:SetPoint("TOPLEFT", parent, "TOPLEFT", x, y)
  label:SetTextColor(0.91, 0.79, 0.64)

  local bar = CreateFrame("StatusBar", nil, parent)
  bar:SetSize(428, 7)
  bar:SetPoint("TOPLEFT", label, "BOTTOMLEFT", 0, -6)
  bar:SetStatusBarTexture("Interface\\Buttons\\WHITE8x8")
  bar:SetStatusBarColor(0.87, 0.61, 0.30, 1)
  Skin.Panel(bar)
  bar.label = label
  return bar
end

local function CreateJournalCard(parent, x, title, cell, action)
  local card = Skin.Row(parent, 450, 104)
  card.mark:Hide()
  card:SetPoint("BOTTOMLEFT", parent, "BOTTOMLEFT", x, 16)
  local cover = Skin.Banner(card, 446, 100, 2, -2)
  Skin.Paint(cover, cell, 446, 100)
  local label = card:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  label:SetPoint("BOTTOMLEFT", card, "BOTTOMLEFT", 16, 14)
  Skin.Heading(label, 21)
  label:SetText(title)
  card:SetScript("OnClick", action)
end

function UI:CreateHereTab(parent)
  local panel = CreateFrame("Frame", nil, parent)
  panel:SetAllPoints()
  Skin.Panel(panel)
  panel.cover = Skin.Banner(panel, 948, 286, 2, -2)

  local where = panel:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  where:SetPoint("BOTTOMLEFT", panel, "TOPLEFT", 26, -174)
  where:SetText("CURRENT LOCATION")
  where:SetTextColor(1, 0.78, 0.46)

  local zoneHeading = panel:CreateFontString(nil, "OVERLAY", "GameFontNormalHuge")
  zoneHeading:SetPoint("TOPLEFT", where, "BOTTOMLEFT", 0, -4)
  zoneHeading:SetPoint("RIGHT", panel, "RIGHT", -24, 0)
  zoneHeading:SetJustifyH("LEFT")
  zoneHeading:SetMaxLines(1)
  Skin.Heading(zoneHeading, 37)
  panel.zoneHeading = zoneHeading

  local placeTour = panel:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  placeTour:SetPoint("TOPLEFT", zoneHeading, "BOTTOMLEFT", 0, -4)
  placeTour:SetPoint("RIGHT", panel, "RIGHT", -24, 0)
  placeTour:SetJustifyH("LEFT")
  placeTour:SetWordWrap(false)
  panel.placeTour = placeTour

  local playHereBtn = Skin.Button(panel, nil, "primary")
  playHereBtn:SetSize(178, 28)
  playHereBtn:SetPoint("TOPLEFT", panel, "TOPLEFT", 26, -247)
  playHereBtn:SetText("Play Local Tour")
  playHereBtn:SetScript("OnClick", function()
    WoWCosmos:PlayTourForCurrentLocation()
  end)
  panel.playHereBtn = playHereBtn

  local openLoreBtn = Skin.Button(panel)
  openLoreBtn:SetSize(146, 28)
  openLoreBtn:SetPoint("LEFT", playHereBtn, "RIGHT", 8, 0)
  openLoreBtn:SetText("Read Local Lore")
  openLoreBtn:SetScript("OnClick", function()
    local pid = WoWCosmos.MapLookup:GetCurrentPlaceId()
    if pid and WoWCosmos.Data.Lore[pid] then
      UI:OpenLore(pid)
    else
      UI:SelectTab("lore")
    end
  end)
  panel.openLoreBtn = openLoreBtn

  local refreshBtn = Skin.Button(panel)
  refreshBtn:SetSize(92, 28)
  refreshBtn:SetPoint("LEFT", openLoreBtn, "RIGHT", 8, 0)
  refreshBtn:SetText("Refresh")
  refreshBtn:SetScript("OnClick", function() UI:RefreshHereTab() end)

  local journal = CreateFrame("Frame", nil, panel)
  journal:SetPoint("TOPLEFT", panel, "TOPLEFT", 20, -300)
  journal:SetPoint("BOTTOMRIGHT", panel, "TOPRIGHT", -20, -398)
  Skin.Panel(journal)

  local summary = journal:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  summary:SetPoint("TOPLEFT", journal, "TOPLEFT", 12, -12)
  summary:SetPoint("RIGHT", journal, "RIGHT", -12, 0)
  summary:SetJustifyH("LEFT")
  summary:SetSpacing(4)
  summary:SetMaxLines(3)
  panel.summary = summary

  panel.places = CreateJournalMeter(journal, 12, -62)
  panel.chapters = CreateJournalMeter(journal, 460, -62)
  CreateJournalCard(panel, 20, "Browse Audio Tours", Skin.ForTour("arthas-menethil"), function()
    UI:SelectTab("tours")
  end)
  CreateJournalCard(panel, 482, "Explore the Lore Codex", Skin.ForPlace("silvermoon-city"), function()
    UI:SelectTab("lore")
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
  local tour = tours[1]

  Skin.Paint(panel.cover, Skin.ForPlace(placeId), 948, 286)
  panel.zoneHeading:SetText((entry and entry.name) or displayName or "Exploring Azeroth")
  panel.placeTour:SetText(tour and tour.title or "")
  panel.playHereBtn:SetText(tour and "Play Local Tour" or "Browse Audio Tours")
  panel.openLoreBtn:SetText(entry and "Read Local Lore" or "Browse Lore Codex")
  panel.summary:SetText(entry and (entry.lead or entry.note) or
    "Open the World Map to explore faraway realms, or browse the Lore Codex to find a destination.")

  local visited = WoWCosmos:CountTable(WoWCosmos.db and WoWCosmos.db.visitedPlaces)
  local completed = WoWCosmos:CountTable(WoWCosmos.db and WoWCosmos.db.completedChapters)
  local stats = WoWCosmos.Data.Stats
  local totalPlaces = stats.loreCount or 0
  local totalChapters = stats.stopCount or 0
  panel.places.label:SetText(string.format("Places explored  %d / %d", visited, totalPlaces))
  panel.places:SetMinMaxValues(0, math.max(1, totalPlaces))
  panel.places:SetValue(visited)
  panel.chapters.label:SetText(string.format("Chapters completed  %d / %d", completed, totalChapters))
  panel.chapters:SetMinMaxValues(0, math.max(1, totalChapters))
  panel.chapters:SetValue(completed)
end

-- =========================================================================
-- Settings & Audio Packs Tab
-- =========================================================================
local function CreateCheckbox(parent, label, yOffset, getter, setter)
  local cb = Skin.Checkbox(parent, label)
  cb:SetPoint("TOPLEFT", parent, "TOPLEFT", 18, yOffset)
  cb:SetScript("OnShow", function(selfCb)
    selfCb:SetChecked(getter())
  end)
  cb:SetScript("OnClick", function(selfCb)
    setter(selfCb:GetChecked() and true or false)
  end)
  return cb
end

local function CreatePackCard(parent, path, title, y)
  local card = CreateFrame("Frame", nil, parent)
  card:SetPoint("TOPRIGHT", parent, "TOPRIGHT", -22, y)
  card:SetSize(400, 80)
  Skin.Panel(card)

  local icon = Skin.Art(card)
  icon:SetPoint("LEFT", card, "LEFT", 12, 0)
  icon:SetSize(56, 56)
  icon:SetTexture("Interface\\AddOns\\WoWCosmos\\Media\\" .. path)

  local name = card:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  name:SetPoint("TOPLEFT", card, "TOPLEFT", 82, -16)
  name:SetText(title)
  Skin.Heading(name, 19)

  local status = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  status:SetPoint("TOPLEFT", name, "BOTTOMLEFT", 0, -8)
  return status
end

function UI:CreateSettingsTab(parent)
  local panel = CreateFrame("Frame", nil, parent)
  panel:SetAllPoints()
  Skin.Panel(panel)

  Skin.Banner(panel, 440, 540, 510, -3)
  local title = panel:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  title:SetPoint("TOPLEFT", panel, "TOPLEFT", 18, -16)
  Skin.Heading(title, 24)
  title:SetText("Settings")

  local audioTitle = panel:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  audioTitle:SetPoint("TOPLEFT", panel, "TOPLEFT", 530, -271)
  Skin.Heading(audioTitle, 24)
  audioTitle:SetText("Optional Audio Packs")
  panel.chroniclesStatus = CreatePackCard(panel, "ChroniclesIcon", "Chronicles & Sagas", -307)
  panel.raidsStatus = CreatePackCard(panel, "RaidsIcon", "Raid Lore Tours", -397)

  CreateCheckbox(panel, "Show tour prompts on zone and raid entry", -62,
    function() return WoWCosmos.db.autoPromptOnZone end,
    function(v) WoWCosmos.db.autoPromptOnZone = v end)

  CreateCheckbox(panel, "Auto-advance to the next chapter", -92,
    function() return WoWCosmos.db.autoAdvanceChapters end,
    function(v) WoWCosmos.db.autoAdvanceChapters = v end)

  CreateCheckbox(panel, "Hide tour prompts in combat", -122,
    function() return WoWCosmos.db.hideToastInCombat end,
    function(v) WoWCosmos.db.hideToastInCombat = v end)

  CreateCheckbox(panel, "Play optional tour music on the Music channel", -152,
    function() return WoWCosmos.db.playThemeBed end,
    function(v) WoWCosmos.db.playThemeBed = v end)

  CreateCheckbox(panel, "Show the WoWCosmos minimap icon", -182,
    function() return WoWCosmos.db.showMinimapButton end,
    function(v)
      WoWCosmos.db.showMinimapButton = v
      UI:UpdateMinimapVisibility()
    end)

  CreateCheckbox(panel, "Show the lore drawer on the World Map", -212,
    function() return WoWCosmos.db.showWorldMapPanel end,
    function(v)
      WoWCosmos.db.showWorldMapPanel = v
      if WoWCosmos.WorldMap and WoWCosmos.WorldMap.drawer then
        WoWCosmos.WorldMap.drawer:SetShown(v)
      end
    end)

  local chLabel = panel:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  chLabel:SetPoint("TOPLEFT", panel, "TOPLEFT", 18, -268)
  chLabel:SetText("Narration audio channel")

  local channelButton = Skin.Button(panel)
  channelButton:SetSize(128, 28)
  channelButton:SetPoint("LEFT", chLabel, "RIGHT", 12, 0)
  panel.channelButton = channelButton

  local menu = CreateFrame("Frame", nil, panel)
  menu:SetSize(128, 94)
  menu:SetPoint("TOPLEFT", channelButton, "BOTTOMLEFT", 0, -4)
  menu:SetFrameLevel(channelButton:GetFrameLevel() + 6)
  menu:EnableMouse(true)
  Skin.Panel(menu)
  menu:Hide()
  panel:HookScript("OnHide", function() menu:Hide() end)
  menu:SetScript("OnUpdate", function()
    if IsMouseButtonDown("LeftButton") and not MouseIsOver(menu) and not MouseIsOver(channelButton) then
      menu:Hide()
    end
  end)
  channelButton:SetScript("OnClick", function() menu:SetShown(not menu:IsShown()) end)

  local channels = { "Dialog", "Master", "SFX" }
  panel.channelOptions = {}
  for i, channel in ipairs(channels) do
    local option = Skin.Button(menu, nil, "tab")
    option:SetSize(120, 26)
    option:SetPoint("TOPLEFT", menu, "TOPLEFT", 4, -4 - (i - 1) * 30)
    option:SetText(channel)
    option:SetScript("OnClick", function()
      WoWCosmos.db.soundChannel = channel
      menu:Hide()
      UI:RefreshSettingsTab()
    end)
    panel.channelOptions[channel] = option
  end

  local getPacksBtn = Skin.Button(panel)
  getPacksBtn:SetSize(178, 28)
  getPacksBtn:SetPoint("BOTTOMRIGHT", panel, "BOTTOMRIGHT", -22, 22)
  getPacksBtn:SetText("Copy Audio Pack Link")
  getPacksBtn:SetScript("OnClick", function()
    UI:ShowCopyLink("https://wowcosmos.com/addon/", "Download WoWCosmos_Audio_Chronicles & WoWCosmos_Audio_Raids:")
  end)

  local resetPromptsBtn = Skin.Button(panel)
  resetPromptsBtn:SetSize(180, 28)
  resetPromptsBtn:SetPoint("TOPLEFT", chLabel, "BOTTOMLEFT", 0, -44)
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
  local function PackStatus(key)
    if WoWCosmos.audioPacks[key] then return "|cFFACE2B6Installed|r" end
    return "Transcript only"
  end
  panel.chroniclesStatus:SetText(PackStatus("chronicles"))
  panel.raidsStatus:SetText(PackStatus("raids"))

  local selected = WoWCosmos.db and WoWCosmos.db.soundChannel or "Dialog"
  panel.channelButton:SetText(selected .. "   ▾")
  for channel, option in pairs(panel.channelOptions) do
    option:SetEnabled(channel ~= selected)
  end
end

-- =========================================================================
-- Main Window Shell
-- =========================================================================
function UI:CreateMainWindow()
  local f = CreateFrame("Frame", "WoWCosmosMainFrame", UIParent)
  local width, height = 1000, 730
  f:SetSize(width, height)
  local function FitWindow()
    local availableWidth, availableHeight = UIParent:GetWidth(), UIParent:GetHeight()
    if availableWidth > 0 and availableHeight > 0 then
      f:SetScale(math.min(1, availableWidth / (width + 28), availableHeight / (height + 28)))
    end
  end
  f:RegisterEvent("DISPLAY_SIZE_CHANGED")
  f:RegisterEvent("UI_SCALE_CHANGED")
  f:SetScript("OnEvent", FitWindow)
  f:SetScript("OnShow", FitWindow)
  f:SetPoint("CENTER")
  f:SetFrameStrata("HIGH")
  f:SetMovable(true)
  f:EnableMouse(true)
  f:SetClampedToScreen(true)
  f:RegisterForDrag("LeftButton")
  f:SetScript("OnDragStart", f.StartMoving)
  f:SetScript("OnDragStop", f.StopMovingOrSizing)
  f:Hide()
  Skin.Frame(f)
  Skin.Banner(f, 952, 94, 24, -16, true)

  -- Allow Escape key to close the window
  table.insert(UISpecialFrames, "WoWCosmosMainFrame")

  local logo = f:CreateTexture(nil, "ARTWORK")
  logo:SetSize(48, 48)
  logo:SetPoint("TOPLEFT", f, "TOPLEFT", 49, -37)
  Skin.ArtBorder(f, logo, -1)
  logo:SetTexture("Interface\\AddOns\\WoWCosmos\\Media\\WoWCosmosIcon")

  local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  title:SetPoint("TOPLEFT", logo, "TOPRIGHT", 12, 1)
  Skin.Heading(title, 30)
  title:SetText("WoWCosmos")
  local subtitle = f:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  subtitle:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 1, -5)
  subtitle:SetText("Atlas, Lore & Audio Tours")

  local closeBtn = Skin.Button(f)
  closeBtn:SetSize(24, 24)
  closeBtn:SetPoint("TOPRIGHT", f, "TOPRIGHT", -24, -20)
  closeBtn:SetText("×")
  closeBtn:SetScript("OnClick", function() f:Hide() end)

  -- Navigation Tabs
  local tabDefs = {
    { key = "here", label = "Here & Now" },
    { key = "tours", label = "Audio Tours" },
    { key = "lore", label = "Lore Codex" },
    { key = "settings", label = "Settings & Packs" },
  }
  f.tabButtons = {}
  local prevTab = nil
  for i = 1, #tabDefs do
    local td = tabDefs[i]
    local tb = Skin.Button(f, nil, "tab")
    tb:SetSize(136, 30)
    if prevTab then
      tb:SetPoint("LEFT", prevTab, "RIGHT", 6, 0)
    else
      tb:SetPoint("TOPLEFT", f, "TOPLEFT", 24, -117)
    end
    tb:SetText(td.label)
    tb.tabKey = td.key
    tb:SetScript("OnClick", function()
      UI:SelectTab(td.key)
    end)
    f.tabButtons[i] = tb
    prevTab = tb
  end

  local webHeaderBtn = Skin.Button(f)
  webHeaderBtn:SetSize(134, 30)
  webHeaderBtn:SetPoint("TOPRIGHT", f, "TOPRIGHT", -24, -117)
  webHeaderBtn:SetText("wowcosmos.com")
  webHeaderBtn:SetScript("OnClick", function()
    UI:ShowCopyLink("https://wowcosmos.com/", "Open the full interactive 3D Warcraft Atlas & Model Viewer:")
  end)

  local body = CreateFrame("Frame", nil, f)
  body:SetPoint("TOPLEFT", f, "TOPLEFT", 24, -154)
  body:SetPoint("BOTTOMRIGHT", f, "BOTTOMRIGHT", -24, 29)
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
  self.activeTab = tabKey or "here"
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
