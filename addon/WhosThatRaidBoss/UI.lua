-- Who's That Raid Boss?! — 10/10 AAA In-Game Stage, Live 3D Silhouette Viewport & Queue Companion UI
local _, NS = ...
local WTRB = NS.Addon
local Skin = WTRB.Skin
local Engine = WTRB.Engine

local UI = {}
WTRB.UI = UI

local LETTERS = { "A", "B", "C", "D" }
local WINDOW_WIDTH, WINDOW_HEIGHT = 1060, 698
local MIN_WIDTH, MIN_HEIGHT = 700, 572
local MARGIN, GAP, SIDEBAR_WIDTH = 18, 8, 260

local function Clamp(value, minValue, maxValue)
  return math.max(minValue, math.min(maxValue, value))
end

function UI:FitWindow()
  local frame = self.frame
  local availableWidth = math.max(1, UIParent:GetWidth() - 24)
  local availableHeight = math.max(1, UIParent:GetHeight() - 24)
  local scale = math.min(1, availableWidth / MIN_WIDTH, availableHeight / MIN_HEIGHT)
  local maxWidth = math.max(MIN_WIDTH, availableWidth / scale)
  local maxHeight = math.max(MIN_HEIGHT, availableHeight / scale)
  frame:SetScale(scale)
  if frame.SetResizeBounds then
    frame:SetResizeBounds(MIN_WIDTH, MIN_HEIGHT, maxWidth, maxHeight)
  else
    frame:SetMinResize(MIN_WIDTH, MIN_HEIGHT)
    frame:SetMaxResize(maxWidth, maxHeight)
  end
  frame:SetSize(
    Clamp(tonumber(WTRB.db.windowWidth) or WINDOW_WIDTH, MIN_WIDTH, maxWidth),
    Clamp(tonumber(WTRB.db.windowHeight) or WINDOW_HEIGHT, MIN_HEIGHT, maxHeight)
  )
end

function UI:SetPanelsOpen(open)
  self.panelsOpen = open
  self:LayoutWindow()
end

function UI:LayoutWindow()
  local frame = self.frame
  local width, height = frame:GetSize()
  local docked = self.panelsOpen and width >= 920
  local contentWidth = width - 2 * MARGIN - (docked and SIDEBAR_WIDTH + GAP or 0)
  local function Place(region, x, y, newWidth)
    region:ClearAllPoints()
    region:SetPoint("TOPLEFT", frame, "TOPLEFT", x, -y)
    if newWidth then region:SetWidth(newWidth) end
  end

  local variantWidth = (contentWidth - 3 * GAP) / 4
  for i, variant in ipairs(Engine.VARIANT_ORDER) do
    Place(self.variantBtns[variant], MARGIN + (i - 1) * (variantWidth + GAP), 84, variantWidth)
  end
  local controlGap = 5
  local controlWidth = (contentWidth - 8 * controlGap - GAP) / 8
  for i, mode in ipairs(Engine.MODE_ORDER) do
    Place(self.modeBtns[mode], MARGIN + (i - 1) * (controlWidth + controlGap), 116, controlWidth)
  end
  for i, difficulty in ipairs(Engine.DIFFICULTY_ORDER) do
    local x = MARGIN + contentWidth - (5 - i) * controlWidth - (4 - i) * controlGap
    Place(self.diffBtns[difficulty], x, 116, controlWidth)
  end

  local stageHeight = height - 264
  self.stage:SetSize(contentWidth, stageHeight)
  local artRatio = contentWidth / stageHeight
  local xCrop = math.max(0, (1 - artRatio / 2) / 2)
  local yCrop = math.max(0, 1 - 2 / artRatio)
  self.sunburst:SetTexCoord(xCrop, 1 - xCrop, yCrop, 1)
  self.revealBackdrop:SetTexCoord(xCrop, 1 - xCrop, yCrop, 1)
  self.timerWrap:SetWidth(math.min(560, contentWidth - 32))
  self:SetTimerFraction(self.timerFraction or 1)
  self.revealBar:SetWidth(contentWidth - 16)

  local lifelineWidth, answerHeight = 68, 42
  local deckY = height - 112
  local answerWidth = (contentWidth - 2 * lifelineWidth - 3 * GAP) / 2
  Place(self.fiftyBtn, MARGIN, deckY, lifelineWidth)
  Place(self.hintBtn, MARGIN + contentWidth - lifelineWidth, deckY, lifelineWidth)
  for i, plaque in ipairs(self.plaques) do
    Place(plaque, MARGIN + lifelineWidth + GAP + ((i - 1) % 2) * (answerWidth + GAP),
      deckY + math.floor((i - 1) / 2) * (answerHeight + GAP), answerWidth)
  end

  local medalWidth = (contentWidth - 60) / 3
  for i, card in ipairs(self.podMedalCards) do
    card:ClearAllPoints()
    card:SetPoint("TOPLEFT", 16 + (i - 1) * (medalWidth + GAP), -28)
    card:SetWidth(medalWidth)
    card.nameFs:SetWidth(medalWidth - 14)
  end
  local standingsWidth = math.floor((contentWidth - 52) * 0.43)
  self.podBoard:SetWidth(standingsWidth)
  self.podAwards:SetWidth(contentWidth - 52 - standingsWidth)
  for _, row in ipairs(self.podRankRows) do
    row:SetWidth(standingsWidth - 16)
    row.leftFs:SetWidth(standingsWidth - 108)
  end
  for _, row in ipairs(self.podAwardRows) do
    row:SetWidth(contentWidth - 68 - standingsWidth)
  end

  self.ladderCard:SetShown(self.panelsOpen)
  self.rivalCard:SetShown(self.panelsOpen and height >= 635)
  self.panelsButton:SetText(self.panelsOpen and "Hide Panels" or "Panels")
end

function UI:SetTimerFraction(fraction)
  self.timerFraction = fraction
  self.timerFill:SetWidth(math.max(2, (self.timerWrap:GetWidth() - 4) * fraction))
end

local FALLBACK_CAMERA_DISTANCE = { colossal = 0.92, large = 0.84, medium = 0.73, small = 0.62 }

local function ApplyFittedCamera(model)
  local bounds = model.quizBounds
  if not bounds or not model.MakeCurrentCameraCustom or not model.SetCameraPosition or not model.SetCameraTarget then
    return false
  end
  local aspect = math.max(0.35, model:GetWidth() / math.max(1, model:GetHeight()))
  local zoom = model.quizZoom or 1
  -- Frame the standing model for a full rotation, with room for the reveal animation.
  local distance = (bounds.radius * 0.65 + math.max(bounds.halfHeight, bounds.radius / aspect) * 3.5) * zoom
  local ok = pcall(function()
    model:MakeCurrentCameraCustom()
    model:SetCameraPosition(distance, 0, bounds.centerZ)
    model:SetCameraTarget(0, 0, bounds.centerZ)
  end)
  return ok
end

local function ReadModelBounds(actor)
  local p1, p2 = actor:GetActiveBoundingBox()
  if not p1 or not p2 then return end
  local minX, minY, minZ = p1:GetXYZ()
  local maxX, maxY, maxZ = p2:GetXYZ()
  local height = maxZ - minZ
  local radius = math.max(math.abs(minX), math.abs(maxX), math.abs(minY), math.abs(maxY))
  if not (height > 0 and height < 1000 and radius > 0 and radius < 1000) then return end
  return { halfHeight = height * 0.5, centerZ = (minZ + maxZ) * 0.5, radius = radius }
end

local function ApplySilhouetteLighting(model)
  -- Triple-layered true silhouette: zero light + tight near/far black fog + full desaturation + particles off!
  if CreateVector3D and CreateColor then
    pcall(model.SetLight, model, true, {
      omnidirectional = false,
      point = CreateVector3D(0, 0, -1),
      ambientIntensity = 0,
      ambientColor = CreateColor(0, 0, 0),
      diffuseIntensity = 0,
      diffuseColor = CreateColor(0, 0, 0),
    })
  else
    pcall(model.SetLight, model, true, false, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0)
  end
  if model.SetFogColor then pcall(model.SetFogColor, model, 0.012, 0.008, 0.024) end
  if model.SetFogNear then pcall(model.SetFogNear, model, 0) end
  if model.SetFogFar then pcall(model.SetFogFar, model, 0.01) end
  if model.SetDesaturation then pcall(model.SetDesaturation, model, 1) end
  if model.SetParticlesEnabled then pcall(model.SetParticlesEnabled, model, false) end
  if model.SetShadowEffect then pcall(model.SetShadowEffect, model, 0) end
end

local function ApplyRevealLighting(model)
  if model.ClearFog then pcall(model.ClearFog, model) end
  if model.SetDesaturation then pcall(model.SetDesaturation, model, 0) end
  if model.SetParticlesEnabled then pcall(model.SetParticlesEnabled, model, true) end
  if CreateVector3D and CreateColor then
    pcall(model.SetLight, model, true, {
      omnidirectional = false,
      point = CreateVector3D(-0.45, -0.75, -0.55),
      ambientIntensity = 0.65,
      ambientColor = CreateColor(0.90, 0.86, 0.98),
      diffuseIntensity = 1.08,
      diffuseColor = CreateColor(1.0, 0.94, 0.82),
    })
  else
    pcall(model.SetLight, model, true, false, -0.45, -0.75, -0.55, 0.65, 0.90, 0.86, 0.98, 1.08, 1.0, 0.94, 0.82)
  end
end

local function ApplyModelCamera(model, item, facing)
  if not item then return end
  if not ApplyFittedCamera(model) then
    if model.RefreshCamera then pcall(model.RefreshCamera, model) end
    if model.SetPortraitZoom then pcall(model.SetPortraitZoom, model, 0.35) end
    if model.SetCamDistanceScale then
      local distance = FALLBACK_CAMERA_DISTANCE[item.sc] or FALLBACK_CAMERA_DISTANCE.medium
      pcall(model.SetCamDistanceScale, model, distance * (model.quizZoom or 1))
    end
  end
  if model.SetFacing then pcall(model.SetFacing, model, facing or 0.25) end
end

local function LoadEntryIntoModel(model, item, facing)
  model.quizBounds, model.quizZoom = nil, 1
  model.quizEntry = item
  model:ClearModel()
  local boundsActor = model.quizBoundsActor
  model.quizBoundsTime = nil
  if boundsActor then boundsActor:ClearModel() end
  if item.d and item.d > 0 then
    pcall(model.SetDisplayInfo, model, item.d)
    if boundsActor and boundsActor.SetModelByCreatureDisplayID then
      local ok, accepted = pcall(boundsActor.SetModelByCreatureDisplayID, boundsActor, item.d)
      if ok and accepted ~= false then model.quizBoundsTime = 2 end
    end
  elseif item.m and item.m > 0 then
    pcall(model.SetModel, model, item.m)
    if boundsActor and boundsActor.SetModelByFileID then
      local ok, accepted = pcall(boundsActor.SetModelByFileID, boundsActor, item.m)
      if ok and accepted ~= false then model.quizBoundsTime = 2 end
    end
  end
  ApplyModelCamera(model, item, facing)
end

-- ── Queue Toast Popup ───────────────────────────────────────────────────────
function UI:CreateQueueToast()
  if self.toast then return self.toast end
  local f = CreateFrame("Frame", "WTRBQueueToast", UIParent)
  f:SetSize(356, 98)
  f:SetPoint("TOP", UIParent, "TOP", 0, -110)
  f:SetFrameStrata("DIALOG")
  f:Hide()
  Skin.Panel(f, true)

  local icon = f:CreateTexture(nil, "ARTWORK")
  icon:SetSize(52, 52)
  icon:SetPoint("LEFT", 14, 0)
  icon:SetTexture(Skin.MEDIA .. "AddonIcon")

  local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  title:SetPoint("TOPLEFT", icon, "TOPRIGHT", 12, 4)
  title:SetPoint("TOPRIGHT", -14, -14)
  title:SetJustifyH("LEFT")
  title:SetTextColor(1, 0.86, 0.30)
  f.title = title

  local sub = f:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  sub:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -4)
  sub:SetPoint("TOPRIGHT", -14, -36)
  sub:SetJustifyH("LEFT")
  sub:SetTextColor(0.86, 0.81, 0.92)
  sub:SetText("Play Who's That Raid Boss?! while you wait?")
  f.sub = sub

  local playBtn = Skin.Button(f, nil, "primary")
  playBtn:SetSize(116, 26)
  playBtn:SetPoint("BOTTOMLEFT", icon, "BOTTOMRIGHT", 12, -8)
  playBtn:SetText("Play Now")
  playBtn:SetScript("OnClick", function()
    f:Hide()
    WTRB:ShowMainFrame()
  end)

  local laterBtn = Skin.Button(f, nil, "ghost")
  laterBtn:SetSize(84, 26)
  laterBtn:SetPoint("LEFT", playBtn, "RIGHT", 8, 0)
  laterBtn:SetText("Later")
  laterBtn:SetScript("OnClick", function() f:Hide() end)

  self.toast = f
  return f
end

function WTRB:ShowQueueToast(label)
  local toast = UI:CreateQueueToast()
  toast.title:SetText("In " .. tostring(label or "LFG") .. " Queue!")
  toast:Show()
  WTRB:PlaySFX("open")
end

function WTRB:UpdateQueueToast(label)
  if UI.toast and UI.toast:IsShown() then
    UI.toast.title:SetText("In " .. tostring(label) .. " Queue!")
  end
end

function WTRB:HideQueueToast()
  if UI.toast then UI.toast:Hide() end
end

-- ── Non-Intrusive Party Invite Toast Popup ──────────────────────────────────
function UI:CreatePartyToast()
  if self.partyToast then return self.partyToast end
  local f = CreateFrame("Frame", "WTRBPartyToast", UIParent)
  f:SetSize(372, 102)
  f:SetPoint("TOP", UIParent, "TOP", 0, -110)
  f:SetFrameStrata("DIALOG")
  f:Hide()
  Skin.Panel(f, true)

  local icon = f:CreateTexture(nil, "ARTWORK")
  icon:SetSize(52, 52)
  icon:SetPoint("LEFT", 14, 0)
  icon:SetTexture(Skin.MEDIA .. "AddonIcon")

  local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  title:SetPoint("TOPLEFT", icon, "TOPRIGHT", 12, 4)
  title:SetPoint("TOPRIGHT", -14, -14)
  title:SetJustifyH("LEFT")
  title:SetWordWrap(false)
  title:SetTextColor(0.28, 0.96, 0.62)
  f.title = title

  local sub = f:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  sub:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -4)
  sub:SetPoint("TOPRIGHT", -14, -36)
  sub:SetJustifyH("LEFT")
  sub:SetWordWrap(false)
  sub:SetTextColor(0.88, 0.83, 0.94)
  f.sub = sub

  local joinBtn = Skin.Button(f, nil, "emerald")
  joinBtn:SetSize(124, 26)
  joinBtn:SetPoint("BOTTOMLEFT", icon, "BOTTOMRIGHT", 12, -8)
  joinBtn:SetText("Join Party")
  joinBtn:SetScript("OnClick", function()
    local gid = f.gameId
    f:Hide()
    if gid and WTRB.Party and WTRB.Party:JoinLobby(gid) then
      if WTRB.OpenPartyTab then WTRB:OpenPartyTab() end
    end
  end)
  f.joinBtn = joinBtn

  local dismissBtn = Skin.Button(f, nil, "ghost")
  dismissBtn:SetSize(88, 26)
  dismissBtn:SetPoint("LEFT", joinBtn, "RIGHT", 8, 0)
  dismissBtn:SetText("Dismiss")
  dismissBtn:SetScript("OnClick", function()
    if f.gameId and WTRB.Party then
      WTRB.Party.dismissedGames[f.gameId] = true
    end
    f:Hide()
  end)

  self.partyToast = f
  return f
end

function WTRB:ShowPartyToast(lobby)
  if not lobby then return end
  local toast = UI:CreatePartyToast()
  toast.gameId = lobby.gameId
  toast:ClearAllPoints()
  if UI.toast and UI.toast:IsShown() then
    toast:SetPoint("TOP", UI.toast, "BOTTOM", 0, -10)
  else
    toast:SetPoint("TOP", UIParent, "TOP", 0, -110)
  end
  local chLabel = (WTRB.Party and WTRB.Party.CHANNEL_LABELS[lobby.channel]) or lobby.channel or "Group"
  local vInfo = WTRB.Data.Variants[lobby.variant] or { label = "Raid Boss" }
  toast.title:SetText(tostring(lobby.host) .. " hosted a Live Party!")
  toast.sub:SetText(string.format("%s · %s · %d Rounds", chLabel, vInfo.label or "Quiz", lobby.rounds or 5))
  toast:Show()
  WTRB:PlaySFX("open")
end

function WTRB:HidePartyToast()
  if UI.partyToast then UI.partyToast:Hide() end
end

function UI:IsPartyActive()
  return (WTRB.Party and WTRB.Party.IsInMatch and WTRB.Party:IsInMatch()) and true or false
end

-- ── Main AAA Stage Window ───────────────────────────────────────────────────
function UI:CreateMainFrame()
  if self.frame then return self.frame end

  local f = CreateFrame("Frame", "WhosThatRaidBossFrame", UIParent)
  f:SetSize(WINDOW_WIDTH, WINDOW_HEIGHT)
  f:SetPoint("CENTER")
  f:SetFrameStrata("HIGH")
  f:SetMovable(true)
  f:SetResizable(true)
  f:EnableMouse(true)
  f:SetClampedToScreen(true)
  f:RegisterForDrag("LeftButton")
  f:SetScript("OnDragStart", f.StartMoving)
  f:SetScript("OnDragStop", f.StopMovingOrSizing)
  f:Hide()
  tinsert(UISpecialFrames, "WhosThatRaidBossFrame")

  Skin.MainFrame(f)
  WTRB.mainFrame = f
  self.frame = f
  self.paused = false
  self.pauseReason = nil
  self.flashAlpha = 0
  self.revealSpin = false
  self.draggingModel = false
  self.lastCursorX = 0
  self.lastTickSecond = -1
  self.sidebarTab = "ladder"
  self.panelsOpen = WTRB.db.panelsOpen == true

  -- ── Top Crest Header ──────────────────────────────────────────────────────
  -- Top-Left Queue Status Pill
  local queuePill = CreateFrame("Frame", nil, f)
  queuePill:SetSize(198, 24)
  queuePill:SetPoint("TOPLEFT", MARGIN, -18)
  Skin.Panel(queuePill, true)
  local qDot = queuePill:CreateTexture(nil, "OVERLAY")
  qDot:SetSize(10, 10)
  qDot:SetPoint("LEFT", 10, 0)
  qDot:SetColorTexture(0.45, 0.42, 0.54, 1)
  local qText = queuePill:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  qText:SetPoint("LEFT", qDot, "RIGHT", 7, 0)
  qText:SetPoint("RIGHT", -8, 0)
  qText:SetJustifyH("LEFT")
  qText:SetWordWrap(false)
  qText:SetText("QUEUE READY · IDLE")
  self.queueDot = qDot
  self.queueText = qText

  -- Keep the variant crest inside the draggable header on every screen.
  local logoTex = f:CreateTexture(nil, "OVERLAY", nil, 6)
  logoTex:SetSize(132, 90)
  logoTex:SetPoint("TOP", f, "TOP", 0, 8)
  logoTex:SetTexture(Skin.MEDIA .. "LogoRaidBoss")
  logoTex:SetTexCoord(0, 1, 0.16, 0.84)
  self.logoTex = logoTex

  -- Top-Right Controls: Streak Pill + SFX + Web + Close
  local closeBtn = Skin.Button(f, nil, "crimson")
  closeBtn:SetSize(26, 26)
  closeBtn:SetPoint("TOPRIGHT", -MARGIN, -18)
  closeBtn:SetText("X")
  closeBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("close")
    f:Hide()
  end)

  local webBtn = Skin.Button(f, nil, "ghost")
  webBtn:SetSize(42, 26)
  webBtn:SetPoint("RIGHT", closeBtn, "LEFT", -6, 0)
  webBtn:SetText("Web")
  webBtn:SetScript("OnClick", function()
    WTRB:ShowCopyLinkDialog(WTRB.website, "Play Who's That Raid Boss?! on WoWCosmos.com")
  end)

  local sfxBtn = Skin.Button(f, nil, "ghost")
  sfxBtn:SetSize(44, 26)
  sfxBtn:SetPoint("RIGHT", webBtn, "LEFT", -6, 0)
  sfxBtn:SetScript("OnClick", function()
    WTRB.db.soundEnabled = not WTRB.db.soundEnabled
    UI:UpdateTopBar()
    if WTRB.db.soundEnabled then WTRB:PlaySFX("click") end
  end)
  self.sfxBtn = sfxBtn

  local panelsButton = Skin.Button(f, nil, "ghost")
  panelsButton:SetSize(76, 26)
  panelsButton:SetPoint("RIGHT", sfxBtn, "LEFT", -6, 0)
  panelsButton:SetScript("OnClick", function()
    UI:SetPanelsOpen(not UI.panelsOpen)
    WTRB.db.panelsOpen = UI.panelsOpen
    UI:RefreshSidebar()
  end)
  self.panelsButton = panelsButton

  local streakPill = CreateFrame("Frame", nil, f)
  streakPill:SetSize(96, 22)
  streakPill:SetPoint("TOPLEFT", queuePill, "BOTTOMLEFT", 0, -5)
  Skin.Panel(streakPill, true)
  local streakFs = streakPill:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  streakFs:SetPoint("CENTER", 0, 0)
  streakFs:SetText("STREAK  x0")
  streakFs:SetTextColor(1, 0.78, 0.28)
  self.streakPill = streakPill
  self.streakFs = streakFs

  -- ── Variant Tabs Row (Left 610px) ─────────────────────────────────────────
  self.variantBtns = {}
  local variantLabels = {
    ["raid-boss"]  = "Raid Boss",
    ["world-boss"] = "World Boss",
    ["hero"]       = "Hero",
    ["battle-pet"] = "Battle Pet",
  }
  for _, vid in ipairs(Engine.VARIANT_ORDER) do
    local b = Skin.Button(f, nil, "tab")
    b:SetHeight(26)
    b:SetText(variantLabels[vid])
    b:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      if UI:IsPartyActive() then
        WTRB:Print("Finish or leave your live Party Match to switch solo variants.")
        return
      end
      WTRB.db.variant = vid
      if WTRB.Party and WTRB.Party:IsInLobby() and WTRB.Party:IsHost() then
        WTRB.Party:UpdateHostLobbySettings(vid, nil)
        UI:RefreshModeControls()
        UI:RefreshSidebar()
        return
      end
      UI:StartNewMatch()
    end)
    self.variantBtns[vid] = b
  end

  -- ── Mode & Difficulty Controls Bar ────────────────────────────────────────
  self.modeBtns = {}
  for _, mid in ipairs(Engine.MODE_ORDER) do
    local b = Skin.Button(f, nil, "ghost")
    b:SetHeight(24)
    b:SetText(Engine.MODES[mid].label)
    b:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      if UI:IsPartyActive() then
        WTRB:Print("Finish or leave your live Party Match to switch solo modes.")
        return
      end
      WTRB.db.mode = mid
      UI:StartNewMatch()
    end)
    self.modeBtns[mid] = b
  end

  self.diffBtns = {}
  for _, did in ipairs(Engine.DIFFICULTY_ORDER) do
    local b = Skin.Button(f, nil, "ghost")
    b:SetHeight(24)
    b:SetText(Engine.DIFFICULTIES[did].label)
    b:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      if UI:IsPartyActive() then
        WTRB:Print("Finish or leave your live Party Match to change difficulty.")
        return
      end
      WTRB.db.difficulty = did
      if WTRB.Party and WTRB.Party:IsInLobby() and WTRB.Party:IsHost() then
        WTRB.Party:UpdateHostLobbySettings(nil, did)
        UI:RefreshModeControls()
        UI:RefreshSidebar()
        return
      end
      UI:StartNewMatch()
    end)
    self.diffBtns[did] = b
  end

  -- ── Main Spotlight Stage (610 x 324) ──────────────────────────────────────
  local stage = CreateFrame("Frame", nil, f)
  stage:SetPoint("TOPLEFT", MARGIN, -148)
  Skin.Panel(stage, true)
  self.stage = stage

  local sunburst = stage:CreateTexture(nil, "BACKGROUND", nil, -4)
  sunburst:SetPoint("TOPLEFT", 2, -2)
  sunburst:SetPoint("BOTTOMRIGHT", -2, 2)
  sunburst:SetTexture(Skin.MEDIA .. "StageComic")
  self.sunburst = sunburst

  local revealBackdrop = stage:CreateTexture(nil, "BACKGROUND", nil, -3)
  revealBackdrop:SetAllPoints(sunburst)
  revealBackdrop:SetTexture(Skin.MEDIA .. "StageComicReveal")
  revealBackdrop:Hide()
  self.revealBackdrop = revealBackdrop

  -- Dark radial vignette edges
  local shadeBot = stage:CreateTexture(nil, "BACKGROUND", nil, -2)
  shadeBot:SetPoint("BOTTOMLEFT", 2, 2)
  shadeBot:SetPoint("BOTTOMRIGHT", -2, 2)
  shadeBot:SetHeight(72)
  shadeBot:SetColorTexture(0.04, 0.025, 0.065, 0.78)
  if shadeBot.SetGradient and CreateColor then
    shadeBot:SetColorTexture(1, 1, 1, 1)
    shadeBot:SetGradient("VERTICAL", CreateColor(0.03, 0.02, 0.05, 0.94), CreateColor(0.03, 0.02, 0.05, 0.0))
  end

  -- Live 3D PlayerModel Viewport!
  local model = CreateFrame("PlayerModel", nil, stage)
  model:SetPoint("TOPLEFT", 10, -28)
  model:SetPoint("BOTTOMRIGHT", -10, 55)
  model:EnableMouse(true)
  model:EnableMouseWheel(true)
  model:SetScript("OnModelLoaded", function(selfModel)
    UI:SyncModelAppearance(selfModel)
  end)
  model:SetScript("OnSizeChanged", ApplyFittedCamera)
  -- The PlayerModel draws the silhouette. A transparent ModelScene actor supplies its bounds.
  local sceneOK, boundsScene = pcall(CreateFrame, "ModelScene", nil, stage)
  if sceneOK and boundsScene.CreateActor then
    boundsScene:SetSize(1, 1)
    boundsScene:SetPoint("BOTTOMLEFT")
    boundsScene:SetAlpha(0)
    local actorOK, actor = pcall(boundsScene.CreateActor, boundsScene)
    if actorOK and actor and actor.GetActiveBoundingBox and actor.ClearModel then
      model.quizBoundsActor = actor
      boundsScene:SetScript("OnUpdate", function(_, elapsed)
        if not model.quizBoundsTime then return end
        model.quizBoundsTime = model.quizBoundsTime - elapsed
        local ok, bounds = pcall(ReadModelBounds, actor)
        if ok and bounds then
          model.quizBounds = bounds
          model.quizBoundsTime = nil
          ApplyFittedCamera(model)
        elseif model.quizBoundsTime <= 0 then
          model.quizBoundsTime = nil
        end
      end)
    end
  end
  model:SetScript("OnMouseDown", function(_, button)
    local revealedSolo = (not UI:IsPartyActive()) and UI.match and UI.match.current and UI.match.current.answered
    local revealedParty = UI:IsPartyActive() and WTRB.Party.session and WTRB.Party.session.currentRound and WTRB.Party.session.currentRound.revealed
    if button == "LeftButton" and (revealedSolo or revealedParty) then
      UI.draggingModel = true
      UI.revealSpin = false
      UI.lastCursorX = GetCursorPosition()
    end
  end)
  model:SetScript("OnMouseUp", function()
    UI.draggingModel = false
  end)
  model:SetScript("OnMouseWheel", function(selfModel, delta)
    if not selfModel.quizEntry then return end
    selfModel.quizZoom = Clamp((selfModel.quizZoom or 1) * 0.88 ^ delta, 0.52, 1.65)
    local facing = selfModel.GetFacing and selfModel:GetFacing()
    ApplyModelCamera(selfModel, selfModel.quizEntry, facing)
  end)
  self.model = model

  -- White/gold Reveal Flash Overlay (dedicated frame ABOVE 3D PlayerModel so flash covers the boss!)
  local flashFrame = CreateFrame("Frame", nil, stage)
  flashFrame:SetPoint("TOPLEFT", 2, -2)
  flashFrame:SetPoint("BOTTOMRIGHT", -2, 2)
  flashFrame:SetFrameLevel(model:GetFrameLevel() + 8)
  local flash = flashFrame:CreateTexture(nil, "OVERLAY", nil, 6)
  flash:SetAllPoints()
  flash:SetColorTexture(1, 0.94, 0.72, 0)
  flash:Hide()
  self.flashTex = flash

  local hudLevel = model:GetFrameLevel() + 5

  -- Top-Left Stage HUD: Round + Score + Lives
  local hudLeft = CreateFrame("Frame", nil, stage)
  hudLeft:SetSize(260, 26)
  hudLeft:SetPoint("TOPLEFT", 10, -10)
  hudLeft:SetFrameLevel(hudLevel)
  Skin.Fill(hudLeft, "BACKGROUND", -1, 0.05, 0.035, 0.08, 0.88)
  local roundFs = hudLeft:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  roundFs:SetPoint("LEFT", 10, 0)
  roundFs:SetTextColor(1, 0.88, 0.40)
  self.roundFs = roundFs

  local scoreFs = hudLeft:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  scoreFs:SetPoint("RIGHT", -10, 0)
  scoreFs:SetTextColor(0.32, 0.95, 0.62)
  self.scoreFs = scoreFs

  -- Top-Right Stage HUD: Live 3D Status / Era & Lore Hint Badge
  local hintPill = CreateFrame("Frame", nil, stage)
  hintPill:SetSize(258, 26)
  hintPill:SetPoint("TOPRIGHT", -10, -10)
  hintPill:SetFrameLevel(hudLevel)
  Skin.Fill(hintPill, "BACKGROUND", -1, 0.06, 0.04, 0.11, 0.90)
  local hintFs = hintPill:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  hintFs:SetPoint("LEFT", 8, 0)
  hintFs:SetPoint("RIGHT", -8, 0)
  hintFs:SetJustifyH("CENTER")
  hintFs:SetWordWrap(false)
  hintFs:SetTextColor(0.66, 0.94, 1.0)
  hintFs:SetText("LIVE IN-GAME 3D SILHOUETTE")
  self.hintPill = hintPill
  self.hintFs = hintFs

  -- Glowing Countdown Energy Bar (Bottom of Stage)
  local timerWrap = CreateFrame("Frame", nil, stage)
  timerWrap:SetSize(392, 22)
  timerWrap:SetPoint("BOTTOM", stage, "BOTTOM", 0, 12)
  timerWrap:SetFrameLevel(hudLevel)
  Skin.Panel(timerWrap, true)
  local timerFill = timerWrap:CreateTexture(nil, "ARTWORK")
  timerFill:SetPoint("TOPLEFT", 2, -2)
  timerFill:SetPoint("BOTTOMLEFT", 2, 2)
  timerFill:SetWidth(1)
  timerFill:SetColorTexture(0.98, 0.76, 0.22, 0.95)
  local timerFs = timerWrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  timerFs:SetPoint("CENTER", 0, 0)
  timerFs:SetShadowColor(0, 0, 0, 1)
  timerFs:SetShadowOffset(1, -1)
  self.timerWrap = timerWrap
  self.timerFill = timerFill
  self.timerFs = timerFs

  -- Post-Reveal Ribbon (Replaces Timer Bar after answering)
  local revealBar = CreateFrame("Frame", nil, stage)
  revealBar:SetSize(586, 56)
  revealBar:SetPoint("BOTTOM", stage, "BOTTOM", 0, 8)
  revealBar:SetFrameLevel(hudLevel + 1)
  Skin.Panel(revealBar, true)
  revealBar:Hide()
  self.revealBar = revealBar

  local revealTitle = revealBar:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  revealTitle:SetPoint("TOPLEFT", 12, -8)
  revealTitle:SetPoint("TOPRIGHT", -228, -8)
  revealTitle:SetJustifyH("LEFT")
  revealTitle:SetWordWrap(false)
  self.revealTitle = revealTitle

  local revealSub = revealBar:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  revealSub:SetPoint("BOTTOMLEFT", 12, 9)
  revealSub:SetPoint("BOTTOMRIGHT", -228, 9)
  revealSub:SetJustifyH("LEFT")
  revealSub:SetWordWrap(false)
  revealSub:SetTextColor(0.84, 0.79, 0.90)
  self.revealSub = revealSub

  local nextBtn = Skin.Button(revealBar, nil, "primary")
  nextBtn:SetSize(116, 34)
  nextBtn:SetPoint("RIGHT", -10, 0)
  nextBtn:SetText("Next Boss ->")
  nextBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if UI:IsPartyActive() then
      if WTRB.Party and WTRB.Party:IsHost() then
        WTRB.Party:HostNextStep()
      end
      return
    end
    UI:AdvanceRound()
  end)
  self.nextBtn = nextBtn

  local dossierBtn = Skin.Button(revealBar, nil, "ghost")
  dossierBtn:SetSize(92, 34)
  dossierBtn:SetPoint("RIGHT", nextBtn, "LEFT", -8, 0)
  dossierBtn:SetText("3D Web Link")
  dossierBtn:SetScript("OnClick", function()
    local target = nil
    if UI:IsPartyActive() and WTRB.Party.session and WTRB.Party.session.currentRound then
      target = WTRB.Party.session.currentRound.target
    elseif UI.match and UI.match.current then
      target = UI.match.current.target
    end
    if target then
      local url = "https://wowcosmos.com/models/" .. tostring(target.s or "") .. "/"
      WTRB:ShowCopyLinkDialog(url, "Inspect " .. target.n .. " in 3D on WoWCosmos")
    end
  end)
  self.dossierBtn = dossierBtn

  -- WHO'S IN THE LEAD Banner (Party Reveal Banner floating cleanly above revealBar)
  local partyLeadBanner = CreateFrame("Frame", nil, stage)
  partyLeadBanner:SetSize(446, 26)
  partyLeadBanner:SetPoint("BOTTOM", stage, "BOTTOM", 0, 68)
  partyLeadBanner:SetFrameLevel(hudLevel + 2)
  Skin.Panel(partyLeadBanner, true)
  partyLeadBanner:Hide()
  local partyLeadFs = partyLeadBanner:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  partyLeadFs:SetPoint("LEFT", 10, 0)
  partyLeadFs:SetPoint("RIGHT", -10, 0)
  partyLeadFs:SetJustifyH("CENTER")
  partyLeadFs:SetWordWrap(false)
  partyLeadFs:SetTextColor(1, 0.88, 0.34)
  self.partyLeadBanner = partyLeadBanner
  self.partyLeadFs = partyLeadFs

  -- Match Summary Overlay (Covers Stage & 3D Model cleanly on Match End)
  local summary = CreateFrame("Frame", nil, stage)
  summary:SetPoint("TOPLEFT", 6, -6)
  summary:SetPoint("BOTTOMRIGHT", -6, 6)
  summary:SetFrameLevel(model:GetFrameLevel() + 14)
  Skin.Panel(summary, true)
  summary:Hide()
  self.summary = summary

  local sumKicker = summary:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  sumKicker:SetPoint("TOP", 0, -24)
  sumKicker:SetTextColor(0.88, 0.80, 0.96)
  self.sumKicker = sumKicker

  local sumRank = summary:CreateFontString(nil, "OVERLAY", "GameFontNormalHuge")
  sumRank:SetPoint("TOP", sumKicker, "BOTTOM", 0, -8)
  Skin.Heading(sumRank, 28)
  self.sumRank = sumRank

  local sumScore = summary:CreateFontString(nil, "OVERLAY", "GameFontHighlightLarge")
  sumScore:SetPoint("TOP", sumRank, "BOTTOM", 0, -14)
  sumScore:SetTextColor(1, 0.92, 0.56)
  self.sumScore = sumScore

  local sumStats = summary:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  sumStats:SetPoint("TOP", sumScore, "BOTTOM", 0, -10)
  sumStats:SetTextColor(0.88, 0.84, 0.95)
  self.sumStats = sumStats

  local sumRival = summary:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  sumRival:SetPoint("TOP", sumStats, "BOTTOM", 0, -14)
  sumRival:SetTextColor(0.35, 0.90, 1.0)
  self.sumRival = sumRival

  local playAgainBtn = Skin.Button(summary, nil, "primary")
  playAgainBtn:SetSize(148, 34)
  playAgainBtn:SetPoint("BOTTOM", -166, 26)
  playAgainBtn:SetText("Play Again")
  playAgainBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("start")
    UI:StartNewMatch()
  end)

  local shareChatBtn = Skin.Button(summary, nil, "emerald")
  shareChatBtn:SetSize(156, 34)
  shareChatBtn:SetPoint("BOTTOM", 0, 26)
  shareChatBtn:SetText("Share to Chat")
  shareChatBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.GuildComms then WTRB.GuildComms:ShareMatchToChat(UI.match) end
  end)

  local webChallengeBtn = Skin.Button(summary, nil, "ghost")
  webChallengeBtn:SetSize(148, 34)
  webChallengeBtn:SetPoint("BOTTOM", 166, 26)
  webChallengeBtn:SetText("Copy Web Link")
  webChallengeBtn:SetScript("OnClick", function()
    WTRB:ShowCopyLinkDialog(WTRB.website, "Play Who's That Raid Boss?! on WoWCosmos.com")
  end)

  -- Live Party Podium Overlay (Gold/Silver/Bronze + Ranked Standings + Glory & Shame Awards!)
  local partyPodium = CreateFrame("Frame", nil, stage)
  partyPodium:SetPoint("TOPLEFT", 6, -6)
  partyPodium:SetPoint("BOTTOMRIGHT", -6, 6)
  partyPodium:SetFrameLevel(model:GetFrameLevel() + 15)
  Skin.Panel(partyPodium, true)
  partyPodium:Hide()
  self.partyPodium = partyPodium

  local podKicker = partyPodium:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  podKicker:SetPoint("TOP", 0, -10)
  podKicker:SetTextColor(1, 0.86, 0.34)
  self.podKicker = podKicker

  -- Top 3 Gold / Silver / Bronze Cards
  self.podMedalCards = {}
  local medalSpecs = {
    { label = "#1 GOLD",   br = 1.00, bg = 0.82, bb = 0.24, fr = 0.24, fg = 0.17, fb = 0.05 },
    { label = "#2 SILVER", br = 0.72, bg = 0.82, bb = 0.94, fr = 0.11, fg = 0.14, fb = 0.20 },
    { label = "#3 BRONZE", br = 0.88, bg = 0.54, bb = 0.24, fr = 0.20, fg = 0.11, fb = 0.07 },
  }
  for i = 1, 3 do
    local ms = medalSpecs[i]
    local card = CreateFrame("Frame", nil, partyPodium)
    card:SetSize(182, 52)
    card:SetPoint("TOPLEFT", 16 + (i - 1) * 192, -28)
    card.border = Skin.Fill(card, "BACKGROUND", -2, ms.br, ms.bg, ms.bb, 0.95)
    card.bg = Skin.Fill(card, "BACKGROUND", -1, ms.fr, ms.fg, ms.fb, 0.96)
    card.bg:ClearAllPoints()
    card.bg:SetPoint("TOPLEFT", 1.5, -1.5)
    card.bg:SetPoint("BOTTOMRIGHT", -1.5, 1.5)

    local tagFs = card:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    tagFs:SetPoint("TOP", 0, -5)
    tagFs:SetText(ms.label)
    tagFs:SetTextColor(ms.br, ms.bg, ms.bb)

    local nameFs = card:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    nameFs:SetPoint("CENTER", 0, -2)
    nameFs:SetWidth(168)
    nameFs:SetJustifyH("CENTER")
    nameFs:SetWordWrap(false)
    card.nameFs = nameFs

    local scoreFs = card:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    scoreFs:SetPoint("BOTTOM", 0, 5)
    scoreFs:SetTextColor(0.32, 0.96, 0.62)
    card.scoreFs = scoreFs

    self.podMedalCards[i] = card
  end

  -- Left Column: Full Ranked Leaderboard
  local podBoard = CreateFrame("Frame", nil, partyPodium)
  podBoard:SetSize(242, 166)
  podBoard:SetPoint("TOPLEFT", 16, -88)
  Skin.Panel(podBoard, false)
  self.podBoard = podBoard

  local podBoardHdr = podBoard:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  podBoardHdr:SetPoint("TOPLEFT", 8, -6)
  podBoardHdr:SetText("FINAL STANDINGS")
  podBoardHdr:SetTextColor(1, 0.86, 0.40)

  self.podRankRows = {}
  for i = 1, 6 do
    local row = CreateFrame("Frame", nil, podBoard)
    row:SetSize(226, 21)
    row:SetPoint("TOPLEFT", 8, -22 - (i - 1) * 23)
    row.bg = Skin.Fill(row, "BACKGROUND", -1, 0.09, 0.065, 0.14, 0.85)

    row.leftFs = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    row.leftFs:SetPoint("LEFT", 6, 0)
    row.leftFs:SetWidth(134)
    row.leftFs:SetJustifyH("LEFT")
    row.leftFs:SetWordWrap(false)

    row.rightFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.rightFs:SetPoint("RIGHT", -6, 0)
    row.rightFs:SetWidth(82)
    row.rightFs:SetJustifyH("RIGHT")
    row.rightFs:SetWordWrap(false)

    self.podRankRows[i] = row
  end

  -- Right Column: Mario Party Glory & Shame Awards
  local podAwards = CreateFrame("Frame", nil, partyPodium)
  podAwards:SetSize(316, 166)
  podAwards:SetPoint("TOPRIGHT", -16, -88)
  Skin.Panel(podAwards, false)
  self.podAwards = podAwards

  local podAwardsHdr = podAwards:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  podAwardsHdr:SetPoint("TOPLEFT", 8, -6)
  podAwardsHdr:SetText("PARTY AWARDS · GLORY & SHAME")
  podAwardsHdr:SetTextColor(1, 0.72, 0.34)

  self.podAwardRows = {}
  for i = 1, 5 do
    local row = CreateFrame("Frame", nil, podAwards)
    row:SetSize(300, 26)
    row:SetPoint("TOPLEFT", 8, -22 - (i - 1) * 28)
    row.bg = Skin.Fill(row, "BACKGROUND", -1, 0.10, 0.07, 0.15, 0.90)

    row.titleFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.titleFs:SetPoint("LEFT", 6, 0)
    row.titleFs:SetWidth(174)
    row.titleFs:SetJustifyH("LEFT")
    row.titleFs:SetWordWrap(false)

    row.whoFs = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    row.whoFs:SetPoint("RIGHT", -6, 0)
    row.whoFs:SetWidth(114)
    row.whoFs:SetJustifyH("RIGHT")
    row.whoFs:SetWordWrap(false)

    self.podAwardRows[i] = row
  end

  -- Bottom Podium Buttons
  local podRematchBtn = Skin.Button(partyPodium, nil, "primary")
  podRematchBtn:SetSize(148, 32)
  podRematchBtn:SetPoint("BOTTOM", -166, 12)
  podRematchBtn:SetText("Play Again")
  podRematchBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("start")
    if WTRB.Party and WTRB.Party:IsHost() then
      WTRB.Party:HostRematch()
    end
  end)
  self.podRematchBtn = podRematchBtn

  local podShareBtn = Skin.Button(partyPodium, nil, "emerald")
  podShareBtn:SetSize(156, 32)
  podShareBtn:SetPoint("BOTTOM", 0, 12)
  podShareBtn:SetText("Share to Chat")
  podShareBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party then WTRB.Party:SharePodiumToChat() end
  end)
  self.podShareBtn = podShareBtn

  local podLeaveBtn = Skin.Button(partyPodium, nil, "ghost")
  podLeaveBtn:SetSize(148, 32)
  podLeaveBtn:SetPoint("BOTTOM", 166, 12)
  podLeaveBtn:SetText("Back to Solo")
  podLeaveBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party then WTRB.Party:LeaveOrClose() end
  end)
  self.podLeaveBtn = podLeaveBtn

  -- ── Answer Deck & Lifelines ──────────────────────────────────────────────
  local fiftyBtn = Skin.LifelineButton(f, "50/50", "Cut 2")
  fiftyBtn:SetScript("OnClick", function()
    if UI:IsPartyActive() then return end
    if UI.match and Engine.ApplyFiftyFifty(UI.match) then
      WTRB:PlaySFX("lifeline")
      UI:RefreshPlaquesAndLifelines()
    end
  end)
  self.fiftyBtn = fiftyBtn

  self.plaques = {}
  for i = 1, 4 do
    local p = Skin.AnswerPlaque(f, LETTERS[i])
    p:SetHeight(42)
    p:SetScript("OnClick", function()
      if UI:IsPartyActive() then
        UI:OnPickPartyAnswer(i)
      else
        UI:OnPickAnswer(i)
      end
    end)
    self.plaques[i] = p
  end

  local hintBtn = Skin.LifelineButton(f, "HINT", "Lore Clue")
  hintBtn:SetScript("OnClick", function()
    if UI:IsPartyActive() then return end
    if UI.match and Engine.ApplyHint(UI.match) then
      WTRB:PlaySFX("lifeline")
      UI:RefreshHintPill()
      UI:RefreshPlaquesAndLifelines()
    end
  end)
  self.hintBtn = hintBtn

  -- ── Right Sidebar (Guild Queue Ladder + Live 3D Lore Rival) ───────────────
  local sideW = SIDEBAR_WIDTH

  -- Top Sidebar Card: Guild Queue Ladder / My Stats / Options
  local ladderCard = CreateFrame("Frame", nil, f)
  ladderCard:SetSize(sideW, 258)
  ladderCard:SetPoint("TOPRIGHT", -MARGIN, -84)
  ladderCard:SetFrameLevel(model:GetFrameLevel() + 30)
  ladderCard:EnableMouse(true)
  Skin.Panel(ladderCard, true)
  self.ladderCard = ladderCard

  local sideTabs = {
    { id = "party",   label = "Party" },
    { id = "ladder",  label = "Ladder" },
    { id = "stats",   label = "Stats" },
    { id = "options", label = "Opts" },
  }
  self.sideTabBtns = {}
  for idx, tinfo in ipairs(sideTabs) do
    local tb = Skin.Button(ladderCard, nil, "tab")
    tb:SetSize(60, 24)
    tb:SetPoint("TOPLEFT", 7 + (idx - 1) * 62, -8)
    tb:SetText(tinfo.label)
    tb:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      UI.sidebarTab = tinfo.id
      if tinfo.id == "party" and WTRB.Party then
        WTRB.Party:PingChannels(false)
      end
      UI:RefreshSidebar()
    end)
    self.sideTabBtns[tinfo.id] = tb
  end

  -- Party Pane (Live In-Game Multiplayer Lobby, Scanner & Standings)
  local partyPane = CreateFrame("Frame", nil, ladderCard)
  partyPane:SetPoint("TOPLEFT", 8, -38)
  partyPane:SetPoint("BOTTOMRIGHT", -8, 8)
  partyPane:Hide()
  self.partyPane = partyPane

  -- 1) Party Idle View (Channel + Rounds + Host + Open Lobbies + Web Party Link)
  local partyIdle = CreateFrame("Frame", nil, partyPane)
  partyIdle:SetAllPoints()
  self.partyIdleView = partyIdle

  local pChanBtn = Skin.Button(partyIdle, nil, "ghost")
  pChanBtn:SetSize(140, 22)
  pChanBtn:SetPoint("TOPLEFT", 2, -2)
  pChanBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party then WTRB.Party:CycleChannel() end
  end)
  self.partyChanBtn = pChanBtn

  local pRoundsBtn = Skin.Button(partyIdle, nil, "ghost")
  pRoundsBtn:SetSize(96, 22)
  pRoundsBtn:SetPoint("TOPRIGHT", -2, -2)
  pRoundsBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party then WTRB.Party:ToggleRounds() end
  end)
  self.partyRoundsBtn = pRoundsBtn

  local pHostBtn = Skin.Button(partyIdle, nil, "primary")
  pHostBtn:SetSize(240, 28)
  pHostBtn:SetPoint("TOPLEFT", 2, -28)
  pHostBtn:SetText("Host Live Party")
  pHostBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("start")
    if WTRB.Party then WTRB.Party:HostLobby() end
  end)
  self.partyHostBtn = pHostBtn

  local pOpenHdr = partyIdle:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  pOpenHdr:SetPoint("TOPLEFT", 4, -63)
  pOpenHdr:SetText("OPEN LOBBIES")
  pOpenHdr:SetTextColor(1, 0.86, 0.36)

  local pScanBtn = Skin.Button(partyIdle, nil, "ghost")
  pScanBtn:SetSize(48, 18)
  pScanBtn:SetPoint("TOPRIGHT", -2, -60)
  pScanBtn:SetText("Scan")
  pScanBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party then
      WTRB.Party:PingChannels(true)
      UI:RefreshPartyPane()
    end
  end)

  self.partyLobbyRows = {}
  for i = 1, 3 do
    local row = CreateFrame("Frame", nil, partyIdle)
    row:SetSize(240, 28)
    row:SetPoint("TOPLEFT", 2, -82 - (i - 1) * 30)
    row.bg = Skin.Fill(row, "BACKGROUND", -1, 0.10, 0.075, 0.16, 0.92)

    row.infoFs = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    row.infoFs:SetPoint("LEFT", 6, 0)
    row.infoFs:SetWidth(174)
    row.infoFs:SetJustifyH("LEFT")
    row.infoFs:SetWordWrap(false)

    local jb = Skin.Button(row, nil, "emerald")
    jb:SetSize(52, 22)
    jb:SetPoint("RIGHT", -3, 0)
    jb:SetText("Join")
    jb:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      if row.gameId and WTRB.Party then
        WTRB.Party:JoinLobby(row.gameId)
      end
    end)
    row.joinBtn = jb
    row:Hide()
    self.partyLobbyRows[i] = row
  end

  local pEmptyFs = partyIdle:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  pEmptyFs:SetPoint("TOPLEFT", 6, -94)
  pEmptyFs:SetPoint("TOPRIGHT", -6, -94)
  pEmptyFs:SetJustifyH("CENTER")
  pEmptyFs:SetTextColor(0.72, 0.67, 0.80)
  pEmptyFs:SetText("No open guild/group lobbies yet.\nHost one above — friends join in 1 click!")
  self.partyEmptyFs = pEmptyFs

  local pWebBtn = Skin.Button(partyIdle, nil, "ghost")
  pWebBtn:SetSize(240, 24)
  pWebBtn:SetPoint("BOTTOM", 0, 2)
  pWebBtn:SetText("Web Party Link (wowcosmos.com)")
  pWebBtn:SetScript("OnClick", function()
    WTRB:ShowCopyLinkDialog(WTRB.partyWebsite, "Play Live Web Party Mode on WoWCosmos.com")
  end)

  -- 2) Party Lobby View (Room status + Player Roster + Host Start/Lock/Close or Guest Leave)
  local partyLobby = CreateFrame("Frame", nil, partyPane)
  partyLobby:SetAllPoints()
  partyLobby:Hide()
  self.partyLobbyView = partyLobby

  local pRoomBox = CreateFrame("Frame", nil, partyLobby)
  pRoomBox:SetSize(240, 34)
  pRoomBox:SetPoint("TOPLEFT", 2, -2)
  Skin.Panel(pRoomBox, false)
  local pRoomTitle = pRoomBox:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  pRoomTitle:SetPoint("TOPLEFT", 7, -4)
  pRoomTitle:SetPoint("TOPRIGHT", -7, -4)
  pRoomTitle:SetJustifyH("LEFT")
  pRoomTitle:SetWordWrap(false)
  pRoomTitle:SetTextColor(1, 0.86, 0.34)
  self.partyRoomTitle = pRoomTitle

  local pRoomSub = pRoomBox:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  pRoomSub:SetPoint("BOTTOMLEFT", 7, 4)
  pRoomSub:SetPoint("BOTTOMRIGHT", -7, 4)
  pRoomSub:SetJustifyH("LEFT")
  pRoomSub:SetWordWrap(false)
  pRoomSub:SetTextColor(0.68, 0.94, 1.0)
  self.partyRoomSub = pRoomSub

  self.partyRosterRows = {}
  for i = 1, 5 do
    local row = CreateFrame("Frame", nil, partyLobby)
    row:SetSize(240, 20)
    row:SetPoint("TOPLEFT", 2, -40 - (i - 1) * 22)
    row.bg = Skin.Fill(row, "BACKGROUND", -1, 0.10, 0.075, 0.16, 0.88)

    row.nameFs = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    row.nameFs:SetPoint("LEFT", 6, 0)
    row.nameFs:SetWidth(196)
    row.nameFs:SetJustifyH("LEFT")
    row.nameFs:SetWordWrap(false)

    local kb = Skin.Button(row, nil, "crimson")
    kb:SetSize(22, 16)
    kb:SetPoint("RIGHT", -3, 0)
    kb:SetText("x")
    kb:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      if row.playerName and WTRB.Party then
        WTRB.Party:KickPlayer(row.playerName)
      end
    end)
    row.kickBtn = kb
    row:Hide()
    self.partyRosterRows[i] = row
  end

  local pStartBtn = Skin.Button(partyLobby, nil, "emerald")
  pStartBtn:SetSize(138, 26)
  pStartBtn:SetPoint("BOTTOMLEFT", 2, 30)
  pStartBtn:SetText("Start Party")
  pStartBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("start")
    if WTRB.Party then WTRB.Party:HostStartMatch() end
  end)
  self.partyStartBtn = pStartBtn

  local pLockBtn = Skin.Button(partyLobby, nil, "ghost")
  pLockBtn:SetSize(98, 26)
  pLockBtn:SetPoint("BOTTOMRIGHT", -2, 30)
  pLockBtn:SetText("Lock")
  pLockBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party then WTRB.Party:ToggleLock() end
  end)
  self.partyLockBtn = pLockBtn

  local pGuestWaitFs = partyLobby:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  pGuestWaitFs:SetPoint("BOTTOM", 0, 36)
  pGuestWaitFs:SetTextColor(0.32, 0.94, 0.62)
  pGuestWaitFs:SetText("Waiting for host to start...")
  pGuestWaitFs:Hide()
  self.partyGuestWaitFs = pGuestWaitFs

  local pLeaveLobbyBtn = Skin.Button(partyLobby, nil, "crimson")
  pLeaveLobbyBtn:SetSize(240, 24)
  pLeaveLobbyBtn:SetPoint("BOTTOM", 0, 2)
  pLeaveLobbyBtn:SetText("Close Party")
  pLeaveLobbyBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party then WTRB.Party:LeaveOrClose() end
  end)
  self.partyLeaveLobbyBtn = pLeaveLobbyBtn

  -- 3) Party Active Match / Podium View (Live Standings + Leader + Controls)
  local partyMatch = CreateFrame("Frame", nil, partyPane)
  partyMatch:SetAllPoints()
  partyMatch:Hide()
  self.partyMatchView = partyMatch

  local pmHeader = partyMatch:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  pmHeader:SetPoint("TOPLEFT", 4, -2)
  pmHeader:SetTextColor(1, 0.88, 0.40)
  self.partyMatchHdr = pmHeader

  local pmLockCount = partyMatch:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  pmLockCount:SetPoint("TOPRIGHT", -4, -2)
  pmLockCount:SetTextColor(0.32, 0.96, 0.62)
  self.partyMatchLockFs = pmLockCount

  local pmLeadBox = CreateFrame("Frame", nil, partyMatch)
  pmLeadBox:SetSize(240, 24)
  pmLeadBox:SetPoint("TOPLEFT", 2, -20)
  Skin.Panel(pmLeadBox, true)
  local pmLeadFs = pmLeadBox:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  pmLeadFs:SetPoint("LEFT", 6, 0)
  pmLeadFs:SetPoint("RIGHT", -6, 0)
  pmLeadFs:SetJustifyH("CENTER")
  pmLeadFs:SetWordWrap(false)
  pmLeadFs:SetTextColor(1, 0.86, 0.32)
  self.partyMatchLeadFs = pmLeadFs

  self.partyStandingRows = {}
  for i = 1, 5 do
    local row = CreateFrame("Frame", nil, partyMatch)
    row:SetSize(240, 23)
    row:SetPoint("TOPLEFT", 2, -50 - (i - 1) * 25)
    row.bg = Skin.Fill(row, "BACKGROUND", -1, 0.10, 0.075, 0.16, 0.88)

    row.leftFs = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    row.leftFs:SetPoint("LEFT", 6, 0)
    row.leftFs:SetWidth(134)
    row.leftFs:SetJustifyH("LEFT")
    row.leftFs:SetWordWrap(false)

    row.scoreFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.scoreFs:SetPoint("RIGHT", -46, 0)
    row.scoreFs:SetWidth(54)
    row.scoreFs:SetJustifyH("RIGHT")

    row.deltaFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.deltaFs:SetPoint("RIGHT", -6, 0)
    row.deltaFs:SetWidth(38)
    row.deltaFs:SetJustifyH("RIGHT")

    row:Hide()
    self.partyStandingRows[i] = row
  end

  local pmActionBtn = Skin.Button(partyMatch, nil, "primary")
  pmActionBtn:SetSize(118, 26)
  pmActionBtn:SetPoint("BOTTOMLEFT", 2, 2)
  pmActionBtn:SetText("Next Round")
  pmActionBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party and WTRB.Party:IsHost() then
      if WTRB.Party.session and WTRB.Party.session.phase == "podium" then
        WTRB.Party:HostRematch()
      else
        WTRB.Party:HostNextStep()
      end
    end
  end)
  self.partyMatchActionBtn = pmActionBtn

  local pmEndBtn = Skin.Button(partyMatch, nil, "crimson")
  pmEndBtn:SetSize(118, 26)
  pmEndBtn:SetPoint("BOTTOMRIGHT", -2, 2)
  pmEndBtn:SetText("Close Party")
  pmEndBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.Party then WTRB.Party:LeaveOrClose() end
  end)
  self.partyMatchEndBtn = pmEndBtn

  -- Ladder Pane
  local ladderPane = CreateFrame("Frame", nil, ladderCard)
  ladderPane:SetPoint("TOPLEFT", 8, -38)
  ladderPane:SetPoint("BOTTOMRIGHT", -8, 8)
  self.ladderPane = ladderPane

  local hRank = ladderPane:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  hRank:SetPoint("TOPLEFT", 8, -2)
  hRank:SetText("#")
  local hName = ladderPane:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  hName:SetPoint("TOPLEFT", 26, -2)
  hName:SetText("PLAYER")
  local hScore = ladderPane:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  hScore:SetPoint("TOPRIGHT", -48, -2)
  hScore:SetText("SCORE")
  local hStrk = ladderPane:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  hStrk:SetPoint("TOPRIGHT", -8, -2)
  hStrk:SetText("STRK")

  self.ladderRows = {}
  for i = 1, 6 do
    local row = CreateFrame("Frame", nil, ladderPane)
    row:SetSize(240, 24)
    row:SetPoint("TOPLEFT", 2, -20 - (i - 1) * 26)
    row.bg = Skin.Fill(row, "BACKGROUND", -1, 0.09, 0.065, 0.14, 0.85)
    row.rankFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.rankFs:SetPoint("LEFT", 6, 0)
    row.rankFs:SetWidth(18)
    row.rankFs:SetJustifyH("LEFT")

    row.nameFs = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    row.nameFs:SetPoint("LEFT", 24, 0)
    row.nameFs:SetWidth(114)
    row.nameFs:SetJustifyH("LEFT")
    row.nameFs:SetWordWrap(false)

    row.scoreFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.scoreFs:SetPoint("RIGHT", -46, 0)
    row.scoreFs:SetWidth(54)
    row.scoreFs:SetJustifyH("RIGHT")

    row.streakFs = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    row.streakFs:SetPoint("RIGHT", -6, 0)
    row.streakFs:SetWidth(34)
    row.streakFs:SetJustifyH("RIGHT")
    row.streakFs:SetTextColor(1, 0.62, 0.20)

    self.ladderRows[i] = row
  end

  local shareBtn = Skin.Button(ladderPane, nil, "ghost")
  shareBtn:SetSize(236, 24)
  shareBtn:SetPoint("BOTTOM", 0, 2)
  shareBtn:SetText("Share Current Score to Chat")
  shareBtn:SetScript("OnClick", function()
    WTRB:PlaySFX("click")
    if WTRB.GuildComms then WTRB.GuildComms:ShareMatchToChat(UI.match) end
  end)

  -- Stats Pane
  local statsPane = CreateFrame("Frame", nil, ladderCard)
  statsPane:SetPoint("TOPLEFT", 10, -40)
  statsPane:SetPoint("BOTTOMRIGHT", -10, 10)
  statsPane:Hide()
  self.statsPane = statsPane

  local statsText = statsPane:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  statsText:SetPoint("TOPLEFT", 2, -4)
  statsText:SetPoint("BOTTOMRIGHT", -2, 4)
  statsText:SetJustifyH("LEFT")
  statsText:SetJustifyV("TOP")
  statsText:SetSpacing(6)
  self.statsText = statsText

  -- Options Pane
  local optPane = CreateFrame("Frame", nil, ladderCard)
  optPane:SetPoint("TOPLEFT", 10, -40)
  optPane:SetPoint("BOTTOMRIGHT", -10, 10)
  optPane:Hide()
  self.optPane = optPane

  local function MakeOptionToggle(yOffset, getLabel, onClick)
    local b = Skin.Button(optPane, nil, "ghost")
    b:SetSize(236, 28)
    b:SetPoint("TOPLEFT", 2, yOffset)
    b.refresh = function() b:SetText(getLabel()) end
    b:SetScript("OnClick", function()
      WTRB:PlaySFX("click")
      onClick()
      b.refresh()
      UI:UpdateTopBar()
    end)
    return b
  end

  local QUEUE_MODES = { "toast", "open", "manual" }
  local QUEUE_LABELS = { toast = "Queue: Show Toast", open = "Queue: Auto-Open", manual = "Queue: Manual Only" }

  self.optButtons = {
    MakeOptionToggle(-4, function()
      return QUEUE_LABELS[WTRB.db.queueAutoBehavior or "toast"] or "Queue: Show Toast"
    end, function()
      local cur = WTRB.db.queueAutoBehavior or "toast"
      local nextIdx = 1
      for i = 1, #QUEUE_MODES do
        if QUEUE_MODES[i] == cur then nextIdx = (i % #QUEUE_MODES) + 1 break end
      end
      WTRB.db.queueAutoBehavior = QUEUE_MODES[nextIdx]
    end),
    MakeOptionToggle(-38, function()
      return "Pause in Combat: " .. (WTRB.db.pauseInCombat and "ON" or "OFF")
    end, function() WTRB.db.pauseInCombat = not WTRB.db.pauseInCombat end),
    MakeOptionToggle(-72, function()
      return "Pause on Queue Pop: " .. (WTRB.db.pauseOnQueuePop and "ON" or "OFF")
    end, function() WTRB.db.pauseOnQueuePop = not WTRB.db.pauseOnQueuePop end),
    MakeOptionToggle(-106, function()
      return "Guild Ladder Sync: " .. (WTRB.db.shareGuildScores and "ON" or "OFF")
    end, function() WTRB.db.shareGuildScores = not WTRB.db.shareGuildScores end),
    MakeOptionToggle(-140, function()
      return "Sound Effects: " .. (WTRB.db.soundEnabled and "ON" or "OFF")
    end, function() WTRB.db.soundEnabled = not WTRB.db.soundEnabled end),
    MakeOptionToggle(-174, function()
      return "Minimap Icon: " .. (WTRB.db.showMinimapButton and "SHOWN" or "HIDDEN")
    end, function()
      WTRB.db.showMinimapButton = not WTRB.db.showMinimapButton
      if WTRB.minimapButton then WTRB.minimapButton:SetShown(WTRB.db.showMinimapButton) end
    end),
  }

  -- Bottom Sidebar Card: Lore Rival Speech Bubble + LIVE 3D Rival Portrait!
  local rivalCard = CreateFrame("Frame", nil, f)
  rivalCard:SetSize(sideW, 232)
  rivalCard:SetPoint("TOP", ladderCard, "BOTTOM", 0, -GAP)
  rivalCard:SetFrameLevel(ladderCard:GetFrameLevel())
  rivalCard:EnableMouse(true)
  Skin.Panel(rivalCard, true)
  self.rivalCard = rivalCard

  -- Parchment speech bubble
  local bubble = CreateFrame("Frame", nil, rivalCard)
  bubble:SetSize(sideW - 18, 66)
  bubble:SetPoint("TOP", 0, -10)
  Skin.Fill(bubble, "BACKGROUND", -2, 0.56, 0.42, 0.22, 0.96)
  local bInner = Skin.Fill(bubble, "BACKGROUND", -1, 0.93, 0.87, 0.72, 0.98)
  bInner:ClearAllPoints()
  bInner:SetPoint("TOPLEFT", 1.5, -1.5)
  bInner:SetPoint("BOTTOMRIGHT", -1.5, 1.5)

  local quipFs = bubble:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  quipFs:SetPoint("TOPLEFT", 8, -7)
  quipFs:SetPoint("BOTTOMRIGHT", -8, 7)
  quipFs:SetJustifyH("CENTER")
  quipFs:SetJustifyV("MIDDLE")
  quipFs:SetTextColor(0.16, 0.11, 0.06)
  quipFs:SetShadowOffset(0, 0)
  self.quipFs = quipFs

  -- Live 3D Portrait of Lore Rival (Brann / Chromie / Khadgar / Cho / Millhouse)
  local rivalModel = CreateFrame("PlayerModel", nil, rivalCard)
  rivalModel:SetSize(144, 126)
  rivalModel:SetPoint("BOTTOM", 0, 26)
  rivalModel:SetScript("OnModelLoaded", function(selfModel)
    if selfModel.SetCamera then pcall(selfModel.SetCamera, selfModel, 0) end
    if selfModel.SetPortraitZoom then pcall(selfModel.SetPortraitZoom, selfModel, 0.65) end
    if selfModel.SetFacing then pcall(selfModel.SetFacing, selfModel, 0.15) end
    ApplyRevealLighting(selfModel)
  end)
  self.rivalModel = rivalModel

  -- Re-sync 3D models & lighting whenever frame is re-shown (WoW resets hidden PlayerModels!)
  f:SetScript("OnShow", function()
    if C_Timer and C_Timer.After then
      C_Timer.After(0, function()
        if not f:IsShown() then return end
        if UI:IsPartyActive() and WTRB.Party.session and WTRB.Party.session.currentRound then
          local pcur = WTRB.Party.session.currentRound
          if pcur.target then
            LoadEntryIntoModel(UI.model, pcur.target, pcur.facing)
            UI:SyncModelAppearance(UI.model)
          end
        else
          local cur = UI.match and UI.match.current
          if cur and cur.target then
            LoadEntryIntoModel(UI.model, cur.target, cur.facing)
            UI:SyncModelAppearance(UI.model)
          end
        end
        if UI.match and UI.match.rival then
          UI.loadedRivalId = nil
          UI:LoadRivalPortrait(UI.match.rival, UI.quipFs:GetText(), nil)
        end
      end)
    end
  end)

  local rivalNameFs = rivalCard:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  rivalNameFs:SetPoint("BOTTOMLEFT", 10, 8)
  rivalNameFs:SetTextColor(1, 0.86, 0.35)
  self.rivalNameFs = rivalNameFs

  local rivalScoreFs = rivalCard:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  rivalScoreFs:SetPoint("BOTTOMRIGHT", -10, 8)
  rivalScoreFs:SetTextColor(0.35, 0.90, 1.0)
  self.rivalScoreFs = rivalScoreFs

  -- ── Frame OnUpdate Loop (Timer + Reveal Flash + 3D Orbit + Queue Clock) ───
  local queueRefreshAcc = 0
  f:SetScript("OnUpdate", function(_, elapsed)
    -- Queue clock update every 0.5s
    queueRefreshAcc = queueRefreshAcc + elapsed
    if queueRefreshAcc >= 0.5 then
      queueRefreshAcc = 0
      UI:UpdateQueuePill()
    end

    -- Flash burst fade-out
    if UI.flashAlpha > 0 then
      UI.flashAlpha = math.max(0, UI.flashAlpha - elapsed * 2.4)
      UI.flashTex:SetColorTexture(1, 0.94, 0.72, UI.flashAlpha)
      if UI.flashAlpha <= 0 then UI.flashTex:Hide() end
    end

    -- Interactive 3D drag-rotation or gentle reveal turntable
    if UI.draggingModel then
      local cx = GetCursorPosition()
      local dx = cx - UI.lastCursorX
      UI.lastCursorX = cx
      if UI.model.GetFacing and UI.model.SetFacing then
        pcall(UI.model.SetFacing, UI.model, (UI.model:GetFacing() or 0) + dx * 0.015)
      end
    elseif UI.revealSpin and UI.model.GetFacing and UI.model.SetFacing then
      pcall(UI.model.SetFacing, UI.model, (UI.model:GetFacing() or 0) + elapsed * 0.55)
    end

    -- Active round countdown timer (Party Mode or Solo Mode)
    if UI:IsPartyActive() then
      local ps = WTRB.Party and WTRB.Party.session
      local pcur = ps and ps.currentRound
      if not UI.paused and ps and not ps.pausedForEncounter and ps.phase == "playing" and pcur and not pcur.revealed then
        pcur.timeLeft = WTRB.Party:GetRoundTimeLeft()
        local frac = math.max(0, math.min(1, pcur.timeLeft / math.max(1, pcur.timerSec)))
        UI:SetTimerFraction(frac)
        if pcur.lockedIn then
          UI.timerFs:SetText(string.format("LOCKED IN · %.1fs", pcur.timeLeft))
          UI.timerFill:SetColorTexture(0.22, 0.85, 0.56, 0.90)
        else
          UI.timerFs:SetText(string.format("%.1fs", pcur.timeLeft))
          if pcur.timeLeft <= 5 then
            local pulse = 0.72 + 0.28 * math.sin(GetTime() * 12)
            UI.timerFill:SetColorTexture(0.96, 0.18, 0.24, pulse)
            local secInt = math.ceil(pcur.timeLeft)
            if secInt ~= UI.lastTickSecond and secInt > 0 then
              UI.lastTickSecond = secInt
              WTRB:PlaySFX("tick")
            end
          elseif pcur.timeLeft <= 10 then
            UI.timerFill:SetColorTexture(0.98, 0.58, 0.14, 0.95)
          else
            UI.timerFill:SetColorTexture(0.98, 0.78, 0.24, 0.95)
          end
        end

        if pcur.timeLeft <= 0 and not pcur.lockedIn then
          UI:OnPickPartyAnswer(nil) -- Party round time's up!
        end
      end
    else
      -- Pause solo timer while in ANY Party session (lobby, match, or podium) so solo never times out in background
      local inAnyParty = WTRB.Party and WTRB.Party.IsInSession and WTRB.Party:IsInSession()
      local match = UI.match
      local cur = match and match.current
      if not UI.paused and not inAnyParty and match and cur and not cur.answered and cur.isTimed then
        cur.timeLeft = math.max(0, cur.timeLeft - elapsed)
        local frac = math.max(0, math.min(1, cur.timeLeft / cur.timerSec))
        UI:SetTimerFraction(frac)
        UI.timerFs:SetText(string.format("%.1fs", cur.timeLeft))

        if cur.timeLeft <= 5 then
          local pulse = 0.72 + 0.28 * math.sin(GetTime() * 12)
          UI.timerFill:SetColorTexture(0.96, 0.18, 0.24, pulse)
          local secInt = math.ceil(cur.timeLeft)
          if secInt ~= UI.lastTickSecond and secInt > 0 then
            UI.lastTickSecond = secInt
            WTRB:PlaySFX("tick")
          end
        elseif cur.timeLeft <= 10 then
          UI.timerFill:SetColorTexture(0.98, 0.58, 0.14, 0.95)
        else
          UI.timerFill:SetColorTexture(0.98, 0.78, 0.24, 0.95)
        end

        if cur.timeLeft <= 0 then
          UI:OnPickAnswer(nil) -- Time's up!
        end
      end
    end
  end)

  local grip = Skin.Button(f, nil, "ghost")
  grip:SetSize(56, 18)
  grip:SetPoint("BOTTOMRIGHT", -3, 2)
  grip:SetText("Resize")
  grip:EnableMouse(true)
  grip:SetScript("OnEnter", function(button)
    GameTooltip:SetOwner(button, "ANCHOR_TOPRIGHT")
    GameTooltip:SetText("Drag to resize")
    GameTooltip:AddLine("Right-click to reset window size.", 1, 1, 1)
    GameTooltip:Show()
  end)
  grip:SetScript("OnLeave", function() GameTooltip:Hide() end)

  local function StopSizing()
    if not UI.resizing then return end
    UI.resizing = false
    f:StopMovingOrSizing()
    WTRB.db.windowWidth, WTRB.db.windowHeight = f:GetSize()
  end
  grip:SetScript("OnMouseDown", function(_, button)
    if button == "LeftButton" then
      GameTooltip:Hide()
      UI.resizing = true
      f:StartSizing("BOTTOMRIGHT")
    elseif button == "RightButton" then
      WTRB.db.windowWidth, WTRB.db.windowHeight = nil, nil
      f:ClearAllPoints()
      f:SetPoint("CENTER")
      UI:FitWindow()
      UI:LayoutWindow()
    end
  end)
  grip:SetScript("OnMouseUp", StopSizing)
  f:HookScript("OnHide", StopSizing)
  f:SetScript("OnSizeChanged", function() UI:LayoutWindow() end)
  f:RegisterEvent("DISPLAY_SIZE_CHANGED")
  f:RegisterEvent("UI_SCALE_CHANGED")
  f:SetScript("OnEvent", function()
    StopSizing()
    UI:FitWindow()
    UI:LayoutWindow()
  end)
  self:FitWindow()
  self:LayoutWindow()
  return f
end

function UI:UpdateQueuePill()
  if not self.queueText then return end
  local qc = WTRB.QueueCompanion
  if qc and qc.inQueue then
    local pulse = 0.65 + 0.35 * math.sin(GetTime() * 5)
    self.queueDot:SetColorTexture(0.20, 0.95, 0.52, pulse)
    local lbl = string.upper(qc.queueLabel or "LFG")
    if #lbl > 11 then lbl = string.sub(lbl, 1, 11) end
    self.queueText:SetText(string.format("IN QUEUE · %s · %s", qc:FormatTime(qc:GetWaitSeconds()), lbl))
    self.queueText:SetTextColor(0.65, 1.0, 0.80)
  elseif self.paused and self.pauseReason then
    self.queueDot:SetColorTexture(1.0, 0.64, 0.18, 1)
    self.queueText:SetText("PAUSED · " .. string.upper(self.pauseReason))
    self.queueText:SetTextColor(1, 0.85, 0.45)
  else
    self.queueDot:SetColorTexture(0.62, 0.54, 0.78, 1)
    self.queueText:SetText("QUEUE COMPANION · READY")
    self.queueText:SetTextColor(0.84, 0.79, 0.92)
  end
end

function UI:UpdateTopBar()
  if not self.frame then return end
  local streak = self.match and self.match.streak or 0
  if self:IsPartyActive() and WTRB.Party and WTRB.Party.session then
    streak = WTRB.Party.session.myStreak or 0
  end
  self.streakFs:SetText("STREAK  x" .. tostring(streak))
  if streak >= 5 then
    self.streakFs:SetTextColor(1.0, 0.36, 0.18)
  elseif streak >= 3 then
    self.streakFs:SetTextColor(1.0, 0.72, 0.20)
  else
    self.streakFs:SetTextColor(0.95, 0.84, 0.52)
  end
  self.sfxBtn:SetText((WTRB.db and WTRB.db.soundEnabled) and "SFX" or "MUTE")
  self:UpdateQueuePill()
end

function UI:RefreshModeControls()
  local curV = WTRB.db.variant or "raid-boss"
  local curM = WTRB.db.mode or "daily"
  local curD = WTRB.db.difficulty or "medium"

  for vid, btn in pairs(self.variantBtns) do
    btn:SetEnabled(vid ~= curV)
  end
  for mid, btn in pairs(self.modeBtns) do
    if mid == curM then
      btn.borderTex:SetColorTexture(1.0, 0.80, 0.28, 1)
      btn.normalTex:SetColorTexture(0.36, 0.22, 0.10, 1)
    else
      btn.borderTex:SetColorTexture(0.42, 0.32, 0.22, 0.92)
      btn.normalTex:SetColorTexture(0.09, 0.07, 0.12, 0.98)
    end
  end
  for did, btn in pairs(self.diffBtns) do
    local d = Engine.DIFFICULTIES[did]
    if did == curD then
      btn.borderTex:SetColorTexture(d.r, d.g, d.b, 1)
      btn.normalTex:SetColorTexture(d.r * 0.25, d.g * 0.25, d.b * 0.25, 1)
    else
      btn.borderTex:SetColorTexture(0.42, 0.32, 0.22, 0.92)
      btn.normalTex:SetColorTexture(0.09, 0.07, 0.12, 0.98)
    end
  end

  -- Apply Variant Theme tint & mashup logo!
  self:ApplyVariantTheme(curV)
end

function UI:ApplyVariantTheme(variantId)
  local curV = variantId or "raid-boss"
  local theme = Skin.VARIANT_THEMES[curV] or Skin.VARIANT_THEMES["raid-boss"]
  self.logoTex:SetTexture(Skin.MEDIA .. theme.logo)
  if curV == "raid-boss" then
    self.sunburst:SetVertexColor(1, 1, 1, 1)
  elseif curV == "world-boss" then
    self.sunburst:SetVertexColor(0.55, 1.0, 0.78, 1)
  elseif curV == "hero" then
    self.sunburst:SetVertexColor(0.62, 0.88, 1.0, 1)
  else
    self.sunburst:SetVertexColor(1.0, 0.82, 0.56, 1)
  end
end

function UI:LoadRivalPortrait(rival, quipText, animId)
  if not rival then return end
  self.rivalNameFs:SetText(rival.name)
  self.rivalScoreFs:SetText("Rival: " .. tostring(self.match and self.match.rivalScore or 0))
  self.quipFs:SetText(quipText or ("Ready to test your Warcraft lore, " .. WTRB:GetPlayerFullName() .. "?"))

  if self.loadedRivalId ~= rival.id then
    self.loadedRivalId = rival.id
    self.rivalModel:ClearModel()
    if rival.d and rival.d > 0 then
      pcall(self.rivalModel.SetDisplayInfo, self.rivalModel, rival.d)
    end
    if self.rivalModel.SetPortraitZoom then pcall(self.rivalModel.SetPortraitZoom, self.rivalModel, 0.65) end
    if self.rivalModel.SetFacing then pcall(self.rivalModel.SetFacing, self.rivalModel, 0.15) end
    ApplyRevealLighting(self.rivalModel)
  end
  if animId and self.rivalModel.SetAnimation then
    pcall(self.rivalModel.SetAnimation, self.rivalModel, animId)
  end
end

function UI:RefreshHintPill()
  local cur = self.match and self.match.current
  if not cur then
    self.hintPill:Hide()
    return
  end
  self.hintPill:Show()
  if cur.answered then
    self.hintFs:SetTextColor(0.66, 0.94, 1.0)
    self.hintFs:SetText("3D REVEAL · DRAG TO ROTATE")
  elseif cur.usedHint then
    local expLabel = Engine.EXPANSION_LABELS[cur.target.e] or cur.target.e or "Azeroth"
    local clue = expLabel
    if cur.target.g and cur.target.g ~= "" and cur.target.g ~= expLabel then
      clue = expLabel .. " · " .. cur.target.g
    end
    self.hintFs:SetTextColor(1.0, 0.86, 0.36)
    self.hintFs:SetText("CLUE: " .. clue)
  else
    self.hintFs:SetTextColor(0.66, 0.94, 1.0)
    self.hintFs:SetText("LIVE IN-GAME 3D SILHOUETTE")
  end
end

function UI:RefreshPlaquesAndLifelines()
  local match = self.match
  local cur = match and match.current
  if not cur then return end

  for i = 1, 4 do
    local p = self.plaques[i]
    local choice = cur.choices[i]
    if choice then
      p:Show()
      p.label:SetText(choice.n)
      if cur.answered then
        p:SetEnabled(false)
        if choice.id == cur.target.id then
          p:SetPlaqueState("correct")
        elseif i == cur.selectedIndex then
          p:SetPlaqueState("wrong")
        else
          p:SetPlaqueState("eliminated")
        end
      elseif cur.eliminated[i] then
        p:SetEnabled(false)
        p:SetPlaqueState("eliminated")
      else
        p:SetEnabled(true)
        p:SetPlaqueState("idle")
      end
    else
      p:Hide()
    end
  end

  -- 50/50 lifeline button state
  local canFifty = (not cur.answered) and (not cur.usedFifty) and match.fiftyLeft > 0
  self.fiftyBtn:SetEnabled(canFifty)
  self.fiftyBtn:SetAlpha(canFifty and 1 or 0.42)
  self.fiftyBtn.countFs:SetText(Engine.DIFFICULTIES[match.difficultyId].allowFiftyFifty and ("x" .. tostring(match.fiftyLeft)) or "LOCKED")

  -- Lore Hint button state
  local canHint = (not cur.answered) and (not cur.usedHint) and match.hintLeft > 0
  self.hintBtn:SetEnabled(canHint)
  self.hintBtn:SetAlpha(canHint and 1 or 0.42)
  self.hintBtn.countFs:SetText(match.modeId == "chill" and "FREE" or ("x" .. tostring(match.hintLeft)))
end

function UI:RefreshPartyPane()
  if not self.partyPane then return end
  local P = WTRB.Party
  if not P then return end

  local s = P.session
  if not s then
    self.partyIdleView:Show()
    self.partyLobbyView:Hide()
    self.partyMatchView:Hide()

    local ch = P:GetSelectedChannel()
    local chLabel = ch and (P.CHANNEL_LABELS[ch] or ch) or "None"
    self.partyChanBtn:SetText("Chan: " .. chLabel)
    self.partyRoundsBtn:SetText(tostring(P.selectedRounds or 5) .. " Rounds")
    self.partyHostBtn:SetEnabled(ch ~= nil)
    self.partyHostBtn:SetAlpha(ch ~= nil and 1 or 0.5)

    local lobbies = P:GetOpenLobbies()
    self.partyEmptyFs:SetShown(#lobbies == 0)
    for i = 1, 3 do
      local row = self.partyLobbyRows[i]
      local lob = lobbies[i]
      if lob then
        row:Show()
        row.gameId = lob.gameId
        local cl = P.CHANNEL_LABELS[lob.channel] or lob.channel
        row.infoFs:SetText(string.format("%s · %s · %dp", tostring(lob.host), tostring(cl), lob.playerCount or 1))
      else
        row.gameId = nil
        row:Hide()
      end
    end
  elseif s.phase == "lobby" then
    self.partyIdleView:Hide()
    self.partyLobbyView:Show()
    self.partyMatchView:Hide()

    local cl = P.CHANNEL_LABELS[s.channel] or s.channel
    local vInfo = WTRB.Data.Variants[s.variant] or { label = "Raid Boss" }
    local statusTag = s.locked and "LOCKED" or "OPEN"
    self.partyRoomTitle:SetText(string.format("LOBBY %s · %s · %s", tostring(s.gameId), string.upper(cl), statusTag))
    self.partyRoomSub:SetText(string.format("%s · %d Rnds · %d Player%s", vInfo.label or "Quiz", s.rounds or 5, P:GetPlayerCount(), P:GetPlayerCount() == 1 and "" or "s"))

    local isHost = (s.role == "host")
    local list = s.playerOrder or {}
    for i = 1, 5 do
      local row = self.partyRosterRows[i]
      if i == 5 and #list > 5 then
        row:Show()
        row.playerName = nil
        row.nameFs:SetText(string.format("+%d more players in lobby...", #list - 4))
        row.nameFs:SetTextColor(0.75, 0.72, 0.85)
        row.kickBtn:Hide()
      elseif list[i] then
        local nm = list[i]
        row:Show()
        row.playerName = nm
        local suffix = (nm == s.host) and " (Host)" or ""
        row.nameFs:SetText(tostring(i) .. ". " .. tostring(nm) .. suffix)
        if nm == s.host then
          row.nameFs:SetTextColor(1, 0.88, 0.36)
        else
          row.nameFs:SetTextColor(0.94, 0.92, 0.98)
        end
        row.kickBtn:SetShown(isHost and nm ~= s.host)
      else
        row.playerName = nil
        row:Hide()
      end
    end

    self.partyStartBtn:SetShown(isHost)
    self.partyLockBtn:SetShown(isHost)
    self.partyLockBtn:SetText(s.locked and "Unlock" or "Lock")
    self.partyGuestWaitFs:SetShown(not isHost)
    self.partyGuestWaitFs:SetText(s.joinDeadline and "Joining party..." or "Waiting for the host to start...")
    self.partyLeaveLobbyBtn:SetText(isHost and "Close Party" or "Leave Party")
  else
    self.partyIdleView:Hide()
    self.partyLobbyView:Hide()
    self.partyMatchView:Show()

    local isHost = (s.role == "host")
    if s.phase == "podium" then
      self.partyMatchHdr:SetText("PARTY COMPLETE!")
      self.partyMatchLockFs:SetText(tostring(P:GetPlayerCount()) .. " PLAYERS")
    else
      self.partyMatchHdr:SetText(string.format("PARTY · RND %d/%d", s.roundIdx or 1, s.totalRounds or s.rounds or 5))
      if isHost then
        self.partyMatchLockFs:SetText(string.format("%d/%d IN", s.answeredCount or 0, P:GetPlayerCount()))
      else
        self.partyMatchLockFs:SetText(s.currentRound and s.currentRound.lockedIn and "LOCKED IN" or "LIVE")
      end
    end

    if s.leaderName then
      local leadPrefix = s.leadChanged and "NEW LEADER: " or "LEADER: "
      self.partyMatchLeadFs:SetText(string.format("%s%s (%d)", leadPrefix, tostring(s.leaderName), s.leaderScore or 0))
    else
      self.partyMatchLeadFs:SetText("WHO'S IN THE LEAD?")
    end

    local standings = s.standings or {}
    for i = 1, 5 do
      local row = self.partyStandingRows[i]
      local rec = standings[i]
      if rec then
        row:Show()
        row.leftFs:SetText(tostring(i) .. ". " .. tostring(rec.name))
        row.scoreFs:SetText(tostring(rec.score or 0))
        if rec.delta and rec.delta > 0 then
          row.deltaFs:SetText("+" .. tostring(rec.delta))
          row.deltaFs:SetTextColor(0.28, 0.96, 0.58)
        elseif s.phase == "podium" then
          row.deltaFs:SetText(tostring(rec.correct or 0) .. "ok")
          row.deltaFs:SetTextColor(0.75, 0.88, 1.0)
        else
          row.deltaFs:SetText("--")
          row.deltaFs:SetTextColor(0.65, 0.58, 0.72)
        end
        if rec.isSelf then
          row.bg:SetColorTexture(0.32, 0.20, 0.10, 0.95)
          row.leftFs:SetTextColor(1, 0.90, 0.42)
        else
          row.bg:SetColorTexture(0.11, 0.08, 0.17, 0.88)
          row.leftFs:SetTextColor(0.95, 0.92, 0.98)
        end
      else
        row:Hide()
      end
    end

    if isHost then
      self.partyMatchActionBtn:Show()
      self.partyMatchEndBtn:SetSize(118, 26)
      self.partyMatchEndBtn:SetText("Close Party")
      if s.phase == "podium" then
        self.partyMatchActionBtn:SetText("Rematch")
        self.partyMatchActionBtn:SetEnabled(true)
      elseif s.phase == "reveal" then
        self.partyMatchActionBtn:SetText((s.roundIdx or 0) >= (s.totalRounds or 1) and "Podium" or "Next Rnd")
        self.partyMatchActionBtn:SetEnabled(true)
      else
        self.partyMatchActionBtn:SetText("Reveal Now")
        self.partyMatchActionBtn:SetEnabled(true)
      end
    else
      self.partyMatchActionBtn:Hide()
      self.partyMatchEndBtn:SetSize(240, 26)
      self.partyMatchEndBtn:SetText("Leave Party")
    end
  end
end

function UI:RefreshSidebar()
  local hasPartyAlert = WTRB.Party and (WTRB.Party:IsInSession() or #WTRB.Party:GetOpenLobbies() > 0)
  for id, btn in pairs(self.sideTabBtns) do
    btn:SetEnabled(id ~= self.sidebarTab)
    if id == "party" then
      btn:SetText(hasPartyAlert and "Party*" or "Party")
    end
  end
  self.partyPane:SetShown(self.sidebarTab == "party")
  self.ladderPane:SetShown(self.sidebarTab == "ladder")
  self.statsPane:SetShown(self.sidebarTab == "stats")
  self.optPane:SetShown(self.sidebarTab == "options")

  if self.sidebarTab == "party" then
    self:RefreshPartyPane()
  elseif self.sidebarTab == "ladder" then
    local entries = WTRB.GuildComms and WTRB.GuildComms:GetSortedLadder(6) or {}
    for i = 1, 6 do
      local row = self.ladderRows[i]
      local rec = entries[i]
      if rec then
        row:Show()
        row.rankFs:SetText(tostring(i))
        row.nameFs:SetText(rec.name)
        row.scoreFs:SetText(tostring(rec.score or 0))
        row.streakFs:SetText("x" .. tostring(rec.streak or 0))
        if rec.isSelf then
          row.bg:SetColorTexture(0.32, 0.20, 0.10, 0.95)
          row.nameFs:SetTextColor(1, 0.90, 0.42)
        elseif rec.isRival then
          row.bg:SetColorTexture(0.08, 0.06, 0.13, 0.72)
          row.nameFs:SetTextColor(0.68, 0.78, 0.92)
        else
          row.bg:SetColorTexture(0.11, 0.08, 0.17, 0.88)
          row.nameFs:SetTextColor(0.95, 0.92, 0.98)
        end
      else
        row:Hide()
      end
    end
  elseif self.sidebarTab == "stats" then
    local db = WTRB.db or {}
    local ans = db.totalAnswered or 0
    local cor = db.totalCorrect or 0
    local pct = ans > 0 and math.floor((cor / ans) * 100 + 0.5) or 0
    local unique = 0
    if type(db.unlockedBosses) == "table" then
      for _ in pairs(db.unlockedBosses) do unique = unique + 1 end
    end
    local key = (db.variant or "raid-boss") .. ":" .. (db.mode or "daily") .. ":" .. (db.difficulty or "medium")
    local hs = db.highScores and db.highScores[key]
    self.statsText:SetText(table.concat({
      "|cFFFFD836Lifetime Mastery|r",
      string.format("Accuracy: |cFF39E58C%d%%|r  (%d / %d)", pct, cor, ans),
      string.format("All-Time Best Streak: |cFFFF9426x%d|r", db.bestStreak or 0),
      string.format("Daily Challenge Streak: |cFF38D9FF%d days|r", Engine.GetDailyStreak()),
      string.format("Unique Bosses Identified: |cFFFFD836%d|r", unique),
      " ",
      "|cFFFFD836Current Mode Best|r",
      hs and string.format("%d pts · %d%% · %s", hs.score or 0, hs.accuracy or 0, hs.rank or "") or "No record yet — set the pace!",
    }, "\n"))
  elseif self.sidebarTab == "options" then
    for i = 1, #self.optButtons do
      self.optButtons[i].refresh()
    end
  end
end

function UI:SyncModelAppearance(selfModel)
  local targetModel = selfModel or self.model
  if not targetModel then return end

  if self:IsPartyActive() and WTRB.Party.session and WTRB.Party.session.currentRound then
    local pcur = WTRB.Party.session.currentRound
    if not pcur.target then return end
    ApplyModelCamera(targetModel, pcur.target, pcur.facing)
    if pcur.revealed then
      ApplyRevealLighting(targetModel)
    else
      ApplySilhouetteLighting(targetModel)
    end
    return
  end

  local cur = self.match and self.match.current
  if not cur or not cur.target then return end
  ApplyModelCamera(targetModel, cur.target, cur.facing)
  if cur.answered then
    ApplyRevealLighting(targetModel)
  else
    ApplySilhouetteLighting(targetModel)
  end
end

function UI:PresentRound()
  local match = self.match
  local cur = match and match.current
  if not cur then return end

  self.summary:Hide()
  if self.partyPodium then self.partyPodium:Hide() end
  if self.partyLeadBanner then self.partyLeadBanner:Hide() end
  self.revealBar:Hide()
  self.revealBackdrop:Hide()
  self.timerWrap:Show()
  self.revealSpin = false
  self.draggingModel = false
  self.lastTickSecond = -1

  -- Load live 3D model and apply pure Silhouette lighting!
  -- If an older Classic client lacks this model (GetModelFileID nil), skip forward gracefully.
  local attempts = 0
  while attempts < 8 do
    LoadEntryIntoModel(self.model, cur.target, cur.facing)
    local fid = self.model.GetModelFileID and self.model:GetModelFileID() or 1
    if fid and fid ~= 0 then break end
    attempts = attempts + 1
    local skipped = Engine.NextRound(match)
    if not skipped then break end
    cur = skipped
  end
  self:SyncModelAppearance(self.model)
  if C_Timer and C_Timer.After then
    C_Timer.After(0, function()
      if UI.frame and UI.frame:IsShown() then UI:SyncModelAppearance(UI.model) end
    end)
  end

  -- Round HUD text
  local roundLabel
  if match.modeId == "endless" then
    roundLabel = string.format("ROUND %d  ·  LIVES %d/%d", match.round, match.lives, match.maxLives)
  elseif match.modeId == "chill" then
    roundLabel = string.format("CHILL ROUND %d", match.round)
  else
    roundLabel = string.format("ROUND %d / %d", match.round, match.totalRounds)
  end
  self.roundFs:SetText(roundLabel)
  self.scoreFs:SetText(string.format("%d PTS", match.score))

  if cur.isTimed then
    self:SetTimerFraction(1)
    self.timerFill:SetColorTexture(0.98, 0.78, 0.24, 0.95)
    self.timerFs:SetText(string.format("%.1fs", cur.timerSec))
  else
    self:SetTimerFraction(1)
    self.timerFill:SetColorTexture(0.24, 0.78, 0.95, 0.75)
    self.timerFs:SetText("QUEUE CHILL · NO TIMER")
  end

  self:RefreshHintPill()
  self:RefreshPlaquesAndLifelines()
  self:UpdateTopBar()
  self:LoadRivalPortrait(match.rival, "Who's hiding in those shadows? Take your best guess!", 60)
end

function UI:OnPickAnswer(choiceIndex)
  local match = self.match
  local cur = match and match.current
  if not cur or cur.answered or self.paused then return end

  Engine.SubmitAnswer(match, choiceIndex)
  self.revealBackdrop:Show()

  -- EPIC REVEAL: Clear silhouette fog, restore studio lights, trigger flash burst & Roar animation!
  ApplyRevealLighting(self.model)
  if self.model.SetAnimation then
    pcall(self.model.SetAnimation, self.model, 55) -- Battle Roar!
  end
  self.flashAlpha = 0.82
  self.flashTex:SetColorTexture(1, 0.94, 0.72, self.flashAlpha)
  self.flashTex:Show()
  self.revealSpin = true

  if cur.wasCorrect then
    WTRB:PlaySFX(match.streak >= 5 and "streak" or "correct")
    self.revealTitle:SetText("IT'S " .. string.upper(cur.target.n) .. "!  +" .. tostring(cur.pointsEarned) .. " PTS")
    self.revealTitle:SetTextColor(0.32, 0.98, 0.62)
  else
    WTRB:PlaySFX("wrong")
    local prefix = choiceIndex == nil and "TIME'S UP! IT'S " or "IT'S "
    self.revealTitle:SetText(prefix .. string.upper(cur.target.n) .. "!")
    self.revealTitle:SetTextColor(1.0, 0.36, 0.40)
  end

  local expLabel = Engine.EXPANSION_LABELS[cur.target.e] or cur.target.e or ""
  local sub = (cur.target.g and cur.target.g ~= "" and (cur.target.g .. " · ") or "") .. expLabel .. "  |  Drag 3D model to inspect!"
  self.revealSub:SetText(sub)

  self.timerWrap:Hide()
  self.revealBar:Show()
  self.nextBtn:SetEnabled(true)
  self.nextBtn:SetText(match.finished and "View Summary" or "Next Boss ->")
  self.scoreFs:SetText(string.format("%d PTS", match.score))

  self:RefreshHintPill()
  self:RefreshPlaquesAndLifelines()
  self:UpdateTopBar()
  self:LoadRivalPortrait(match.rival, cur.rivalQuip, cur.rivalRight and 68 or 185)
  self:RefreshSidebar()
end

function UI:ShowSummary()
  local match = self.match
  if not match then return end

  local total = math.max(1, match.correct + match.wrong)
  local acc = match.correct / total
  local rankName, rankColor = Engine.ComputeRankTier(acc, match.difficultyId)
  local vInfo = WTRB.Data.Variants[match.variantId] or { title = "Who's That Raid Boss?!" }
  local diff = Engine.DIFFICULTIES[match.difficultyId] or Engine.DIFFICULTIES.medium

  self.sumKicker:SetText(string.upper(vInfo.title) .. " · " .. string.upper(diff.label))
  self.sumRank:SetText(rankName)
  self.sumRank:SetTextColor(rankColor[1], rankColor[2], rankColor[3])
  self.sumScore:SetText(string.format("FINAL SCORE: %d PTS", match.score))
  self.sumStats:SetText(string.format("Accuracy: %d/%d (%d%%)   ·   Best Streak: x%d", match.correct, total, math.floor(acc * 100 + 0.5), match.bestStreak))

  if match.rival then
    local beat = match.score >= match.rivalScore
    self.sumRival:SetText(string.format("%s %s (%d vs %d pts)",
      beat and "You defeated" or "Outscored by", match.rival.name, match.score, match.rivalScore))
  else
    self.sumRival:SetText("")
  end

  self.revealBar:Hide()
  self.timerWrap:Hide()
  self.summary:Show()
  WTRB:PlaySFX("victory")
  self:RefreshSidebar()
end

function UI:AdvanceRound()
  if not self.match then return end
  if self.match.finished then
    self:ShowSummary()
    return
  end
  Engine.NextRound(self.match)
  self:PresentRound()
end

function UI:StartNewMatch()
  self:CreateMainFrame()
  if self.partyPodium then self.partyPodium:Hide() end
  if self.partyLeadBanner then self.partyLeadBanner:Hide() end
  self.match = Engine.NewMatch(WTRB.db.variant, WTRB.db.mode, WTRB.db.difficulty)
  Engine.NextRound(self.match)
  self:RefreshModeControls()
  self:RefreshSidebar()
  self:PresentRound()
end

-- ── Live In-Game Party Mode Stage Presentation ──────────────────────────────

function UI:PresentPartyRound(cur)
  if not cur or not cur.target then return end
  local f = self:CreateMainFrame()
  local s = WTRB.Party and WTRB.Party.session
  if not s then return end

  if not self.paused and not (WTRB.Party:IsInCombat() or WTRB.Party:IsCommsRestricted()) and not f:IsShown() then
    f:Show()
  end

  self.summary:Hide()
  self.partyPodium:Hide()
  self.partyLeadBanner:Hide()
  self.revealBar:Hide()
  self.revealBackdrop:Hide()
  self.timerWrap:Show()
  self.revealSpin = false
  self.draggingModel = false
  self.lastTickSecond = -1

  -- Sync variant logo & sunburst tint to party's variant
  self:ApplyVariantTheme(s.variant)

  LoadEntryIntoModel(self.model, cur.target, cur.facing)
  self:SyncModelAppearance(self.model)
  if C_Timer and C_Timer.After then
    C_Timer.After(0, function()
      if UI.frame and UI.frame:IsShown() then UI:SyncModelAppearance(UI.model) end
    end)
  end

  local myScore = s.myScore or 0
  if s.role == "host" and s.players and s.players[s.host] then
    myScore = s.players[s.host].score or 0
  end
  self.roundFs:SetText(string.format("PARTY RND %d / %d", cur.roundIdx, cur.totalRounds))
  self.scoreFs:SetText(string.format("%d PTS", myScore))

  self:SetTimerFraction(1)
  self.timerFill:SetColorTexture(0.98, 0.78, 0.24, 0.95)
  self.timerFs:SetText(string.format("%.1fs", cur.timerSec))

  self.hintPill:Show()
  self.hintFs:SetTextColor(0.32, 0.96, 0.62)
  local totalP = WTRB.Party:GetPlayerCount()
  if s.role == "host" then
    self.hintFs:SetText(string.format("LIVE PARTY · 0 / %d ANSWERED", totalP))
  else
    self.hintFs:SetText(string.format("LIVE PARTY · %d PLAYERS", totalP))
  end

  for i = 1, 4 do
    local p = self.plaques[i]
    local choice = cur.choices[i]
    if choice then
      p:Show()
      p.label:SetText(choice.n)
      p:SetEnabled(true)
      p:SetPlaqueState("idle")
    else
      p:Hide()
    end
  end

  -- Lifelines disabled during fair multiplayer party rounds
  self.fiftyBtn:SetEnabled(false)
  self.fiftyBtn:SetAlpha(0.36)
  self.fiftyBtn.countFs:SetText("PARTY")
  self.hintBtn:SetEnabled(false)
  self.hintBtn:SetAlpha(0.36)
  self.hintBtn.countFs:SetText("PARTY")

  self.sidebarTab = "party"
  self:UpdateTopBar()
  self:RefreshSidebar()
  if self.match and self.match.rival then
    self:LoadRivalPortrait(self.match.rival, "Live Party Round " .. tostring(cur.roundIdx) .. "! Lock in fast!", 60)
  end
end

function UI:OnPickPartyAnswer(choiceIndex)
  local s = WTRB.Party and WTRB.Party.session
  local cur = s and s.currentRound
  if not cur or cur.lockedIn or cur.revealed or self.paused or s.pausedForEncounter
    or WTRB.Party:IsCommsRestricted() then return end
  if WTRB.Party:GetRoundTimeLeft() <= 0 then choiceIndex = nil end

  WTRB:PlaySFX("click")
  for i = 1, 4 do
    local p = self.plaques[i]
    p:SetEnabled(false)
    if i == choiceIndex then
      p:SetPlaqueState("idle")
      p.outerBorder:SetColorTexture(0.28, 0.92, 1.0, 1)
      p.fillTex:SetColorTexture(0.10, 0.20, 0.30, 0.98)
    else
      p:SetPlaqueState("eliminated")
    end
  end

  self.hintFs:SetTextColor(1.0, 0.88, 0.36)
  self.hintFs:SetText(choiceIndex and "LOCKED IN — WAITING FOR REVEAL..." or "TIME'S UP — WAITING FOR REVEAL...")

  WTRB.Party:SubmitLocalAnswer(choiceIndex)
  self:RefreshSidebar()
end

function UI:ShowPartyReveal(rev)
  if not rev or not rev.currentRound then return end
  local cur = rev.currentRound
  local s = WTRB.Party and WTRB.Party.session

  -- Full 3D Reveal + Battle Roar + Flash Burst!
  self.revealBackdrop:Show()
  ApplyRevealLighting(self.model)
  if self.model.SetAnimation then
    pcall(self.model.SetAnimation, self.model, 55)
  end
  self.flashAlpha = 0.82
  self.flashTex:SetColorTexture(1, 0.94, 0.72, self.flashAlpha)
  self.flashTex:Show()
  self.revealSpin = true

  for i = 1, 4 do
    local p = self.plaques[i]
    local choice = cur.choices[i]
    if choice then
      p:SetEnabled(false)
      if choice.id == cur.target.id then
        p:SetPlaqueState("correct")
      elseif i == cur.selectedIndex then
        p:SetPlaqueState("wrong")
      else
        p:SetPlaqueState("eliminated")
      end
    end
  end

  if cur.wasCorrect then
    WTRB:PlaySFX((s and (s.myStreak or 0) >= 3) and "streak" or "correct")
    self.revealTitle:SetText("IT'S " .. string.upper(cur.target.n) .. "!  +" .. tostring(cur.pointsEarned or 0) .. " PTS")
    self.revealTitle:SetTextColor(0.32, 0.98, 0.62)
  else
    WTRB:PlaySFX("wrong")
    local prefix = cur.selectedIndex == nil and "TIME'S UP! IT'S " or "IT'S "
    self.revealTitle:SetText(prefix .. string.upper(cur.target.n) .. "!")
    self.revealTitle:SetTextColor(1.0, 0.36, 0.40)
  end

  local expLabel = Engine.EXPANSION_LABELS[cur.target.e] or cur.target.e or ""
  self.revealSub:SetText((cur.target.g and cur.target.g ~= "" and (cur.target.g .. " · ") or "") .. expLabel .. "  |  Drag 3D model to inspect!")

  -- WHO'S IN THE LEAD Banner!
  local leadPrefix = rev.leadChanged and "NEW LEADER! " or "IN THE LEAD: "
  self.partyLeadFs:SetText(string.format("%s%s  (%d PTS)", leadPrefix, tostring(rev.leaderName or "Champion"), rev.leaderScore or 0))
  if rev.leadChanged then
    self.partyLeadFs:SetTextColor(0.32, 1.0, 0.64)
  else
    self.partyLeadFs:SetTextColor(1.0, 0.88, 0.34)
  end
  self.partyLeadBanner:Show()

  self.timerWrap:Hide()
  self.revealBar:Show()
  self.hintFs:SetTextColor(0.66, 0.94, 1.0)
  self.hintFs:SetText("3D REVEAL · DRAG TO ROTATE")

  local myScore = s and s.myScore or 0
  self.scoreFs:SetText(string.format("%d PTS", myScore))

  local isHost = s and s.role == "host"
  if isHost then
    self.nextBtn:SetEnabled(true)
    self.nextBtn:SetText(rev.roundIdx >= rev.totalRounds and "Show Podium" or "Next Round ->")
  else
    self.nextBtn:SetEnabled(false)
    self.nextBtn:SetText("Next Soon...")
  end

  if self.match and self.match.rival then
    local quip = rev.leadChanged
      and (tostring(rev.leaderName) .. " steals the crown!")
      or (tostring(rev.leaderName) .. " holds the lead — keep fighting!")
    self:LoadRivalPortrait(self.match.rival, quip, cur.wasCorrect and 68 or 185)
  end

  self:UpdateTopBar()
  self:RefreshSidebar()
end

function UI:ShowPartyPodium(data)
  if not data then return end
  local f = self:CreateMainFrame()
  if not self.paused and not (WTRB.Party and (WTRB.Party:IsInCombat() or WTRB.Party:IsCommsRestricted()))
    and not f:IsShown() then
    f:Show()
  end

  local vInfo = WTRB.Data.Variants[data.variant] or { title = "Who's That Raid Boss?!" }
  self.podKicker:SetText(string.format("LIVE PARTY PODIUM · %s · %s", string.upper(data.channelLabel or "PARTY"), string.upper(vInfo.label or "QUIZ")))

  local podium = data.podium or {}
  for i = 1, 3 do
    local card = self.podMedalCards[i]
    local rec = podium[i]
    if rec then
      card:SetAlpha(1)
      card.nameFs:SetText(rec.name)
      card.scoreFs:SetText(string.format("%d PTS · %d/%d", rec.score or 0, rec.correct or 0, data.totalRounds or 5))
    else
      card:SetAlpha(0.35)
      card.nameFs:SetText("---")
      card.scoreFs:SetText("Open Slot")
    end
  end

  for i = 1, 6 do
    local row = self.podRankRows[i]
    local rec = podium[i]
    if rec then
      row:Show()
      row.leftFs:SetText(string.format("#%d %s", i, tostring(rec.name)))
      row.rightFs:SetText(string.format("%d · %d/%d", rec.score or 0, rec.correct or 0, data.totalRounds or 5))
      if rec.isSelf then
        row.bg:SetColorTexture(0.32, 0.20, 0.10, 0.96)
        row.leftFs:SetTextColor(1, 0.90, 0.42)
      else
        row.bg:SetColorTexture(0.10, 0.075, 0.16, 0.88)
        row.leftFs:SetTextColor(0.95, 0.92, 0.98)
      end
    else
      row:Hide()
    end
  end

  local awards = data.awards or {}
  for i = 1, 5 do
    local row = self.podAwardRows[i]
    local aw = awards[i]
    if aw then
      row:Show()
      row.titleFs:SetText(string.format("[%s] %s", aw.tag or "AWARD", aw.title or ""))
      row.titleFs:SetTextColor(aw.r or 1, aw.g or 0.85, aw.b or 0.3)
      row.whoFs:SetText(string.format("%s (%s)", tostring(aw.name), tostring(aw.val or "")))
      if aw.isShame then
        row.bg:SetColorTexture(0.22, 0.08, 0.10, 0.92)
      else
        row.bg:SetColorTexture(0.08, 0.16, 0.14, 0.92)
      end
    else
      row:Hide()
    end
  end

  self.podRematchBtn:SetEnabled(data.isHost and true or false)
  self.podRematchBtn:SetAlpha(data.isHost and 1 or 0.48)
  self.podRematchBtn:SetText(data.isHost and "Play Again" or "Wait for Host")

  self.summary:Hide()
  self.revealBar:Hide()
  self.timerWrap:Hide()
  self.partyLeadBanner:Hide()
  self.partyPodium:Show()
  self.sidebarTab = "party"
  WTRB:PlaySFX("victory")
  self:RefreshSidebar()
end

function UI:RestoreSoloStage()
  self.needsSoloRestore = false
  if self.partyPodium then self.partyPodium:Hide() end
  if self.partyLeadBanner then self.partyLeadBanner:Hide() end
  if self.nextBtn then self.nextBtn:SetEnabled(true) end
  self:RefreshModeControls()
  if not self.match or self.match.finished or (self.match.current and self.match.current.answered) then
    self:StartNewMatch()
  else
    self:PresentRound()
  end
  self:RefreshSidebar()
end

function WTRB:OpenPartyTab()
  local f = UI:CreateMainFrame()
  UI.sidebarTab = "party"
  UI:SetPanelsOpen(true)
  f:Show()
  if UI.needsSoloRestore and not UI:IsPartyActive() then
    UI:RestoreSoloStage()
  elseif not UI.match and not UI:IsPartyActive() then
    UI:StartNewMatch()
  end
  if WTRB.Party then WTRB.Party:PingChannels(true) end
  UI:RefreshSidebar()
  WTRB:PlaySFX("open")
end

function WTRB:HostPartyNow()
  WTRB:OpenPartyTab()
  if WTRB.Party then
    WTRB.Party:HostLobby()
  end
end

-- Public Addon Controls (ALWAYS call f:Show() before loading 3D PlayerModels so frame dimensions exist!)
function WTRB:ShowMainFrame()
  local f = UI:CreateMainFrame()
  f:Show()
  if UI.needsSoloRestore and not UI:IsPartyActive() then
    UI:RestoreSoloStage()
  elseif not UI.match then
    UI:StartNewMatch()
  else
    UI:UpdateTopBar()
    UI:RefreshSidebar()
  end
  WTRB:PlaySFX("open")
end

function WTRB:ToggleMainFrame()
  local f = UI:CreateMainFrame()
  if f:IsShown() then
    WTRB:PlaySFX("close")
    f:Hide()
  else
    WTRB:ShowMainFrame()
  end
end

function WTRB:OpenAndStart(variantId, modeId, difficultyId)
  local f = UI:CreateMainFrame()
  if UI:IsPartyActive() then
    WTRB:Print("You are currently in a live Party Match — finish or leave the party before starting a solo run!")
    f:Show()
    UI.sidebarTab = "party"
    UI:SetPanelsOpen(true)
    UI:RefreshSidebar()
    return
  end
  if variantId and WTRB.Data.Rosters[variantId] then WTRB.db.variant = variantId end
  if modeId and Engine.MODES[modeId] then WTRB.db.mode = modeId end
  if difficultyId and Engine.DIFFICULTIES[difficultyId] then WTRB.db.difficulty = difficultyId end
  f:Show()
  UI:StartNewMatch()
  WTRB:PlaySFX("start")
end

function WTRB:SetPaused(paused, reason)
  UI.paused = paused
  UI.pauseReason = reason
  UI:UpdateQueuePill()
end

WTRB:On("LADDER_UPDATED", function()
  if UI.frame and UI.frame:IsShown() then UI:RefreshSidebar() end
end)

WTRB:On("QUEUE_CHANGED", function()
  if UI.frame and UI.frame:IsShown() then UI:UpdateQueuePill() end
end)

WTRB:On("PARTY_UPDATED", function()
  if UI.frame and UI.frame:IsShown() then
    UI:RefreshSidebar()
    UI:UpdateTopBar()
  end
end)

WTRB:On("PARTY_LOCKIN_COUNT", function(answered, total)
  if UI.frame and UI.frame:IsShown() and UI:IsPartyActive() then
    local s = WTRB.Party and WTRB.Party.session
    if s and s.phase == "playing" then
      UI.hintFs:SetText(string.format("LIVE PARTY · %d / %d ANSWERED", answered or 0, total or 1))
    end
  end
end)

WTRB:On("PARTY_ROUND", function(cur)
  UI:PresentPartyRound(cur)
end)

WTRB:On("PARTY_REVEAL", function(rev)
  UI:ShowPartyReveal(rev)
end)

WTRB:On("PARTY_PODIUM", function(data)
  UI:ShowPartyPodium(data)
end)

WTRB:On("PARTY_REMATCH", function()
  if UI.partyPodium then UI.partyPodium:Hide() end
  if UI.partyLeadBanner then UI.partyLeadBanner:Hide() end
  if UI.frame and UI.frame:IsShown() then
    UI:RestoreSoloStage()
    UI.sidebarTab = "party"
    UI:RefreshSidebar()
  else
    UI.needsSoloRestore = true
  end
end)

WTRB:On("PARTY_ENDED", function()
  if UI.partyPodium then UI.partyPodium:Hide() end
  if UI.partyLeadBanner then UI.partyLeadBanner:Hide() end
  if UI.frame and UI.frame:IsShown() then
    UI:RestoreSoloStage()
  else
    UI.needsSoloRestore = true
  end
end)
