-- WoWCosmos World Map Integration
-- Adds a collapsible Lore & Audio Tours side drawer synced to WorldMapFrame.

local _, NS = ...
local WoWCosmos = NS.Addon
local Skin = WoWCosmos.Skin

local WorldMap = {
  toggleBtn = nil,
  drawer = nil,
  currentPlaceId = nil,
}

WoWCosmos.WorldMap = WorldMap

local function BuildLoreText(placeId, entry)
  local lines = {}
  if entry.lead and entry.lead ~= "" then
    table.insert(lines, "|cFFFFE6A7" .. entry.lead .. "|r")
  end
  if entry.note and entry.note ~= "" then
    table.insert(lines, "\n" .. entry.note)
  end
  if entry.sections and #entry.sections > 0 then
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
  if entry.books and #entry.books > 0 then
    table.insert(lines, "\n|cFF7DD3FCFurther Reading (Warcraft Lore Library)|r")
    for i = 1, #entry.books do
      local bk = entry.books[i]
      table.insert(lines, "• |cFFFFFFFF" .. (bk.title or bk.id) .. "|r — " .. (bk.note or ""))
    end
  end
  if #lines == 0 then
    return "Explore this region on the interactive 3D globe at wowcosmos.com."
  end
  return table.concat(lines, "\n")
end

function WorldMap:RefreshForMap(mapID)
  if not self.drawer then return end
  local placeId = WoWCosmos.MapLookup:ResolveMapID(mapID)
  self.currentPlaceId = placeId

  local mapName = "Azeroth & The Cosmos"
  if mapID and C_Map and C_Map.GetMapInfo then
    local info = C_Map.GetMapInfo(mapID)
    if info and info.name then
      mapName = info.name
    end
  end

  local entry = placeId and WoWCosmos.Data.Lore[placeId]
  local tours = placeId and WoWCosmos.MapLookup:GetToursForPlace(placeId) or {}

  Skin.Paint(self.drawer.cover, Skin.ForPlace(placeId), 294, 120)
  self.drawer.zoneTitle:SetText(entry and entry.name or mapName)
  if entry then
    self.drawer.metaText:SetText(string.format("%d tours · %d references", #tours, entry.books and #entry.books or 0))
    self.drawer.bodyText:SetText(BuildLoreText(placeId, entry))
    self.drawer.openCodexBtn:Enable()
  else
    self.drawer.metaText:SetText("Browse the World Map")
    self.drawer.bodyText:SetText(
      "Select a continent, zone, or city on the World Map to inspect its WoWCosmos lore dossier and matching narrated audio tours.\n\n"
      .. "You can also open the full WoWCosmos Atlas window (/wc) to browse all "
      .. tostring((WoWCosmos.Data.Stats and WoWCosmos.Data.Stats.tourCount) or #WoWCosmos.Data.Tours)
      .. " Audio Tours and offworld realms like Argus, K'aresh, and the Elemental Planes."
    )
    self.drawer.openCodexBtn:Enable()
  end

  -- Adjust scroll child height to fit content
  local textHeight = self.drawer.bodyText:GetStringHeight() or 200
  self.drawer.scrollChild:SetHeight(math.max(240, textHeight + 24))
  self.drawer.scrollFrame:SetVerticalScroll(0)

  if #tours > 0 then
    self.drawer.tourBtn:SetText("Play: " .. (tours[1].title or "Audio Tour"))
    self.drawer.tourBtn:Enable()
    self.drawer.tourBtn.tourId = tours[1].id
    self.drawer.tourBtn.stopIndex = 1
    if tours[1].stops then
      for i = 1, #tours[1].stops do
        if tours[1].stops[i].placeId == placeId then
          self.drawer.tourBtn.stopIndex = i
          break
        end
      end
    end
  else
    self.drawer.tourBtn:SetText("Browse All Audio Tours")
    self.drawer.tourBtn:Enable()
    self.drawer.tourBtn.tourId = nil
  end
end

function WorldMap:CreateDrawer()
  if not WorldMapFrame then return end

  local btn = Skin.Button(WorldMapFrame, "WoWCosmosWorldMapButton")
  btn:SetSize(118, 22)
  btn:SetPoint("TOPRIGHT", WorldMapFrame, "TOPRIGHT", -38, -2)
  btn:SetFrameLevel(WorldMapFrame:GetFrameLevel() + 20)
  btn:SetText("|cFFD4AF37WoWCosmos|r")
  btn:SetScript("OnClick", function()
    if WorldMap.drawer:IsShown() then
      WorldMap.drawer:Hide()
      if WoWCosmos.db then WoWCosmos.db.showWorldMapPanel = false end
    else
      WorldMap.drawer:Show()
      if WoWCosmos.db then WoWCosmos.db.showWorldMapPanel = true end
      if WorldMapFrame.GetMapID then
        WorldMap:RefreshForMap(WorldMapFrame:GetMapID())
      end
    end
  end)
  self.toggleBtn = btn

  local drawer = CreateFrame("Frame", "WoWCosmosWorldMapDrawer", WorldMapFrame)
  drawer:SetWidth(318)
  local function PositionDrawer()
    drawer:ClearAllPoints()
    local mapRight = WorldMapFrame:GetRight()
    local mapScale = WorldMapFrame:GetEffectiveScale()
    local screenRight = UIParent:GetWidth() * UIParent:GetEffectiveScale()
    if mapRight and screenRight - mapRight * mapScale >= 322 * mapScale then
      drawer:SetPoint("TOPLEFT", WorldMapFrame, "TOPRIGHT", 4, 0)
      drawer:SetPoint("BOTTOMLEFT", WorldMapFrame, "BOTTOMRIGHT", 4, 0)
    else
      drawer:SetPoint("TOPRIGHT", WorldMapFrame, "TOPRIGHT", -8, -30)
      drawer:SetPoint("BOTTOMRIGHT", WorldMapFrame, "BOTTOMRIGHT", -8, 8)
    end
  end
  PositionDrawer()
  WorldMapFrame:HookScript("OnSizeChanged", PositionDrawer)
  drawer:HookScript("OnShow", PositionDrawer)
  drawer:SetFrameLevel(WorldMapFrame:GetFrameLevel() + 18)
  drawer:EnableMouse(true)

  Skin.Frame(drawer)
  drawer.cover = Skin.Banner(drawer, 294, 120, 12, -42)

  local headerIcon = drawer:CreateTexture(nil, "ARTWORK")
  headerIcon:SetSize(24, 24)
  headerIcon:SetPoint("TOPLEFT", drawer, "TOPLEFT", 12, -12)
  Skin.ArtBorder(drawer, headerIcon)
  headerIcon:SetTexture("Interface\\AddOns\\WoWCosmos\\Media\\WoWCosmosIcon")

  local header = drawer:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  header:SetPoint("LEFT", headerIcon, "RIGHT", 8, 0)
  Skin.Heading(header, 13)
  header:SetText("WoWCosmos Lore")

  local closeBtn = Skin.Button(drawer)
  closeBtn:SetText("×")
  closeBtn:SetSize(24, 24)
  closeBtn:SetPoint("TOPRIGHT", drawer, "TOPRIGHT", -4, -4)
  closeBtn:SetScript("OnClick", function()
    drawer:Hide()
    if WoWCosmos.db then WoWCosmos.db.showWorldMapPanel = false end
  end)

  local zoneTitle = drawer:CreateFontString(nil, "OVERLAY", "GameFontHighlightLarge")
  zoneTitle:SetPoint("BOTTOMLEFT", drawer, "TOPLEFT", 22, -136)
  zoneTitle:SetPoint("RIGHT", drawer, "RIGHT", -22, 0)
  zoneTitle:SetJustifyH("LEFT")
  zoneTitle:SetMaxLines(2)
  Skin.Heading(zoneTitle, 21)
  drawer.zoneTitle = zoneTitle

  local metaText = drawer:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  metaText:SetPoint("TOPLEFT", zoneTitle, "BOTTOMLEFT", 0, -6)
  metaText:SetPoint("RIGHT", drawer, "RIGHT", -14, 0)
  metaText:SetJustifyH("LEFT")
  metaText:SetTextColor(0.89, 0.77, 0.67)
  drawer.metaText = metaText

  local tourBtn = Skin.Button(drawer, nil, "primary")
  tourBtn:SetHeight(24)
  tourBtn:SetPoint("TOPLEFT", drawer, "TOPLEFT", 14, -172)
  tourBtn:SetPoint("RIGHT", drawer, "RIGHT", -14, 0)
  tourBtn:SetText("Browse All Audio Tours")
  tourBtn:SetScript("OnClick", function(selfBtn)
    if selfBtn.tourId and WoWCosmos.UI then
      WoWCosmos.UI:OpenTour(selfBtn.tourId, selfBtn.stopIndex or 1, true)
    elseif WoWCosmos.UI then
      WoWCosmos.UI:Toggle(true, "tours")
    end
  end)
  drawer.tourBtn = tourBtn

  local scrollFrame = Skin.Scroll(drawer, "WoWCosmosWorldMapScroll")
  scrollFrame:SetPoint("TOPLEFT", tourBtn, "BOTTOMLEFT", 0, -10)
  scrollFrame:SetPoint("BOTTOMRIGHT", drawer, "BOTTOMRIGHT", -30, 44)
  drawer.scrollFrame = scrollFrame

  local scrollChild = CreateFrame("Frame", nil, scrollFrame)
  scrollChild:SetWidth(266)
  scrollChild:SetHeight(260)
  scrollFrame:SetScrollChild(scrollChild)
  drawer.scrollChild = scrollChild

  local bodyText = scrollChild:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  bodyText:SetPoint("TOPLEFT", scrollChild, "TOPLEFT", 2, -2)
  bodyText:SetWidth(262)
  bodyText:SetJustifyH("LEFT")
  bodyText:SetSpacing(3)
  bodyText:SetWordWrap(true)
  drawer.bodyText = bodyText

  local openCodexBtn = Skin.Button(drawer)
  openCodexBtn:SetSize(142, 24)
  openCodexBtn:SetPoint("BOTTOMLEFT", drawer, "BOTTOMLEFT", 14, 12)
  openCodexBtn:SetText("Open Full Atlas")
  openCodexBtn:SetScript("OnClick", function()
    if WorldMap.currentPlaceId and WoWCosmos.Data.Lore[WorldMap.currentPlaceId] then
      WoWCosmos.UI:OpenLore(WorldMap.currentPlaceId)
    else
      WoWCosmos.UI:Toggle(true, "lore")
    end
  end)
  drawer.openCodexBtn = openCodexBtn

  local webBtn = Skin.Button(drawer)
  webBtn:SetSize(134, 24)
  webBtn:SetPoint("BOTTOMRIGHT", drawer, "BOTTOMRIGHT", -14, 12)
  webBtn:SetText("3D Globe URL")
  webBtn:SetScript("OnClick", function()
    local slug = WorldMap.currentPlaceId and ("#retail/" .. WorldMap.currentPlaceId) or ""
    WoWCosmos.UI:ShowCopyLink("https://wowcosmos.com/atlas/" .. slug, "Open in browser for the interactive 3D Azeroth Globe & Cosmos:")
  end)
  drawer.webBtn = webBtn

  self.drawer = drawer

  if WoWCosmos.db and WoWCosmos.db.showWorldMapPanel == false then
    drawer:Hide()
  end

  if WorldMapFrame.OnMapChanged then
    hooksecurefunc(WorldMapFrame, "OnMapChanged", function(selfMap)
      if WorldMap.drawer and WorldMap.drawer:IsShown() and selfMap.GetMapID then
        WorldMap:RefreshForMap(selfMap:GetMapID())
      end
    end)
  end

  WorldMapFrame:HookScript("OnShow", function(selfMap)
    if WoWCosmos.db and WoWCosmos.db.showWorldMapPanel ~= false then
      WorldMap.drawer:Show()
    end
    if selfMap.GetMapID then
      WorldMap:RefreshForMap(selfMap:GetMapID())
    end
  end)
end

function WorldMap:Initialize()
  if WorldMapFrame then
    self:CreateDrawer()
  end
end
